/** Rast, Wache und Irrlichter: Ereignisse, die Zeit statt Klingen verlangen. */
import { exact } from '../../core/exact';
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { TAU, dist } from '../../core/math';
import { solidAt } from '../../sim/movement';
import { clearRunEffects, dropForAll, giveXp, xpFor, roomById, runEffect, startFight, story, storyAll } from '../../sim/world/api';
import { easeRunEffects } from '../../sim/world/effects';
import { flag, int, num } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { isGroup } from '../../sim/party';
import { banish, blessing, centerpiece, everyone, finish, fx, lacks, memo, offer, payRes, price, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Rast der Karawane: nur eine Sache je Wanderer
const SLEEP_RISK = 0.3;
const caravanDeals = ({ w, a }: Ctx): Deal[] => {
  /** `fn` nennt auf Wunsch einen anderen Satz */ const one = (fn: (c: Ctx) => string | void, text: string) => (c: Ctx) => { finish(c); const other = fn(c); w.toast(c.a.id, other || text, other ? 'bad' : 'good'); };
  return [
    { id: 'sleep', label: 'Schlafen', tone: 'spirit', desc: `Du wirst voll geheilt. Nachteile bei Erholung und erlittenem Schaden werden halbiert. Mit ${SLEEP_RISK * 100} % Chance finden Schattenjäger das Lager.`, run: one(({ a, i }) => { w.heal(null, a, a.stats.maxHp); a.stamina = a.stats.maxStamina; a.energy = a.stats.maxEnergy; easeRunEffects(w, a, ['w_weary', 'w_brittle']); if (!w.rng.chance(SLEEP_RISK)) return; for (const p of w.players) if (p !== a) w.toast(p.id, 'Schattenjäger haben euer Lager gefunden!', 'bad'); startFight(w, i.roomId, { kind: 'ambush', waves: [Array.from({ length: Math.min(5, w.players.length + 1) }, () => ({ id: 'shadow_hunter' as const }))] }); return 'Du bist voll geheilt, aber Schattenjäger haben euer Lager gefunden!'; }, 'Du hast gut geschlafen und bist voll geheilt.') },
    { id: 'eat', label: 'Aus dem Kessel essen', desc: `Lege ${price(w, 30)} Gold in die Büchse. Dafür bis Laufende: +10 % Höchstleben.`, block: lacks.gold(price(w, 30)), run: one(({ a }) => { payRes(w, a, 'gold', price(w, 30)); runEffect(w, a, 'w_vigor', 0.1); }, 'Das hat gutgetan: +10 % Höchstleben bis Laufende.') },
    { id: 'whet', label: 'Den Schleifstein benutzen', tone: 'physical', desc: `Lege ${price(w, 45)} Gold in die Büchse. Dafür bis Laufende: +5 % kritische Trefferchance.`, block: lacks.gold(price(w, 45)), run: one(({ a }) => { payRes(w, a, 'gold', price(w, 45)); runEffect(w, a, 'w_focus', 0.05); }, 'Deine Waffe ist jetzt schärfer: +5 % kritische Trefferchance bis Laufende.') },
    { id: 'read', label: 'Im Wagenbuch lesen', tone: 'arcane', desc: `Kostet nichts. Du erhältst ${xpFor(w, a.id, 80)} Erfahrung.`, run: one(({ a }) => { giveXp(w, a.id, 80); story(w, a.id, 'event_caravan_book'); }, 'Im Buch steht: „Tag 9. Morgen fahren wir über die Berge nach Hause. Alle sind gesund, sogar der Hund.“') },
  ];
};
addEvent({
  keep: { own: { done: flag } },
  id: 'caravan_rest', name: 'Rast der Karawane', room: 'event', weight: 2.5, regions: ['woods', 'valtheris', 'ashlands'],
  place(s) { s.paint(3.4, GROUND.dirt, 1); centerpiece(s, 'campfire'); s.thing('event', 0, 0, { prompt: 'Am Lager rasten', radius: 0.9, data: { event: 'caravan_rest' } }); s.put('cart', -2.6, -1.4, 0.6); s.put('tent', 2.6, -1.9, -0.5); s.put('log', 1.9, 0.8, 1.2); s.put('crate', -1.2, -2.3, 0.3); s.put('barrel', 0.2, -2.6); s.put('lantern', -1.7, 0.9); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Für mehr hast du hier keine Zeit.')) offer(c, { text: 'Hier hat eine Karawane gerastet. Der Kessel ist noch warm, und an einer Büchse hängt ein Zettel: „Bedient euch und legt etwas Gold hinein.“ Jeder von euch kann hier eine Sache tun.', deals: caravanDeals(c), decline: 'Weiterziehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, caravanDeals); },
});

// ---------------------------------------------------------------- Gedenkfeuer: gemeinsam wachen, ohne die Waffe zu heben
const VIGIL = 14, GLOW = 4.2, TRIES = 2, BURN = 12;
/** Zu diesen Anteilen der Wache kommt je ein Schattling an den Rand des Feuerscheins. */
const PROWL = [0.3, 0.6];
const WHISPERS = ['Eine Stimme aus den Gräbern sagt: „Danke, dass ihr bei uns bleibt.“', 'Greift die Schattlinge nicht an! Weicht ihnen nur aus.', 'Eine Stimme sagt: „Gleich habt ihr es geschafft.“'];
const PEACEFUL = ['dodge', 'hit', 'stagger', 'interact', 'spawn'];
interface Vigil { t?: number; said?: number; /** Warten auf alle */ wait?: number; foes?: number[]; sent?: number; /** abgebrochene Wachen, bleibt über Versuche erhalten */ broken?: number; /** wer am Feuer stand, als die Wache begann */ who?: number[] }
const fireDeals = ({ w, a, i }: Ctx): Deal[] => [
  { id: 'vigil', label: 'Wache halten', tone: 'fire', desc: `Bleibt ${VIGIL} Sekunden lang alle im Feuerschein und greift nicht an. Wenn Schattlinge kommen, weicht nur aus. Lohn: ein Segen für jeden. Danach oder beim ${TRIES}. Abbruch erlischt das Feuer.`, block: () => (i.state === 0 ? null : 'die Wache läuft schon'), run: () => { i.state = 1; i.prompt = ''; Object.assign(memo<Vigil>(w, i), { t: 0, said: 0, wait: 0, foes: [], sent: 0, who: undefined }); for (const p of w.players) w.toast(p.id, 'Kommt alle ans Feuer und greift nicht an.', 'info'); } },
  { id: 'burden', label: 'Nachteile verbrennen', desc: `Preis: ${scaled(w, BURN)} Seelenessenz, nur einmal. Alle Nachteile, die du in diesem Lauf auf dich genommen hast, verschwinden.`, block: (c) => (memo(w, i, a.id).burned ? 'das geht nur einmal' : c.a.mem.runFx?.some((e: { id: string }) => LOADS.includes(e.id as never)) ? lacks.essence(scaled(w, BURN))(c) : 'du hast gerade keine solchen Nachteile'), run: () => { memo(w, i, a.id).burned = true; payRes(w, a, 'essence', scaled(w, BURN)); clearRunEffects(w, a, [...LOADS]); fx(w, i, 'cleanse', 'fire'); w.toast(a.id, 'Deine Nachteile sind verbrannt.', 'good'); } },
];
/** Bricht die Wache ab. Ein Versuch zählt erst, wenn alle schon am Feuer standen. */
function breakVigil(w: World, i: Interactable, begun: boolean) {
  const m = memo<Vigil>(w, i); banish(w, m.foes ?? [], 'fire'); if (begun) m.broken = (m.broken ?? 0) + 1;
  const out = (m.broken ?? 0) >= TRIES; i.state = out ? 2 : 0; i.prompt = out ? '' : 'Ans Gedenkfeuer treten'; i.progress = 0;
  for (const p of w.players) w.toast(p.id, out ? 'Die Wache ist wieder gescheitert. Das Feuer erlischt.' : begun ? 'Die Wache ist gescheitert. Ihr habt noch einen Versuch.' : 'Ihr wart nicht alle am Feuer. Versucht es noch einmal.', 'bad');
}
const LOADS = ['w_frail', 'w_brittle', 'w_weary', 'w_dull'] as const;
addEvent({
  keep: { all: { broken: int(0, TRIES), t: num(0, VIGIL), said: int(0, 9), sent: int(0, 9), wait: num(0, 60) }, own: { burned: flag }, live(_w, i, m, owner) { i.prompt = ''; m.foes = []; m.t ??= 0; m.said ??= 0; m.sent ??= 0; m.wait ??= 0; if (m.t > 0) m.who = [owner.id]; return true; } },
  id: 'memorial_fire', name: 'Das Gedenkfeuer', room: 'event', weight: 2.5,
  place(s) { s.paint(3, GROUND.stone, 0.7); centerpiece(s, 'brazier', 0, { scale: 1.3 }); s.thing('event', 0, 0, { prompt: 'Ans Gedenkfeuer treten', hold: 0.4, radius: 0.8, data: { event: 'memorial_fire' } }); for (const k of [-2, -1, 1, 2]) s.put('gravestone', k * 1.15, -2 + Math.abs(k) * 0.25, k * -0.12); s.put('candles', -1.5, 0.5); s.put('candles', 1.5, 0.5); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { const c = { w, a, i }; offer(c, { text: 'Um dieses Feuer liegen Menschen begraben, die gegen Karhaz gekämpft haben. Wenn ihr eine Weile bei ihnen Wache haltet, bedanken sie sich mit einem Segen.', deals: fireDeals(c), decline: 'Weitergehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, fireDeals); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Vigil>(w, i) as Required<Vigil>, up = w.players.filter((p) => w.isAlive(p) && !(m.who && !m.who.includes(p.id)) && !p.mem.absent), inside = up.filter((p) => dist(p.x, p.z, i.x, i.z) < GLOW);
    const armed = up.some((p) => p.action && !PEACEFUL.includes(p.action.id)), begun = m.t > 0, all = inside.length === up.length; if (!begun) m.wait += dt;
    if (!up.length || (begun ? armed || !all : m.wait > 20)) return breakVigil(w, i, begun);
    if (!all || armed) return; // noch nicht alle da und still
    if (!begun) m.who = (isGroup(w) ? up : w.players).map((p) => p.id); // wer erst später zurückkehrt oder dazukommt, bricht die Wache nicht
    m.t += dt; i.progress = Math.min(0.99, m.t / VIGIL);
    if (m.sent < PROWL.length && m.t > PROWL[m.sent]! * VIGIL) { m.sent++; m.foes.push(...stalk(w, i, 'shadeling', 1, 6.5, i.roomId)); }
    if (m.said < WHISPERS.length && m.t > ((m.said + 1) * VIGIL) / 4) { for (const p of w.players) w.toast(p.id, WHISPERS[m.said]!, 'info'); m.said++; }
    if (m.t < VIGIL) return; i.state = 2; i.progress = 0; banish(w, m.foes, 'fire'); fx(w, i, 'vigil_done', 'fire', 5); storyAll(w, 'event_vigil'); everyone(w, (p) => { giveXp(w, p.id, 50); blessing(w, p, { title: 'Dank der Gefallenen' }); });
  },
});

// ---------------------------------------------------------------- Irrlicht: fangt es, ehe es verlöscht
/** need: Fänge nach Zahl der Spieler */
const CHASE = { need: [5, 7, 9, 11], time: 11, touch: 1.5 };
const needOf = (w: World) => CHASE.need[Math.min(4, Math.max(1, w.players.length)) - 1]!;
/** So viele Fänge bringen wenigstens Essenz. */
const someOf = (need: number) => Math.ceil(need / 2);
interface Chase { t?: number; x?: number; z?: number }
function leap(w: World, i: Interactable, from: { x: number; z: number }) {
  const r = roomById(w, i.roomId)!, m = memo<Chase>(w, i); let best = { x: r.x, z: r.z }, bd = -1;
  for (let k = 0; k < 14; k++) { const a = w.rng.range(0, TAU), d = r.r * w.rng.range(0.15, 0.72), p = w.freeSpot(r.x + exact.sin(a) * d, r.z + exact.cos(a) * d, 0.5); if (solidAt(w.map, p.x, p.z) || dist(p.x, p.z, r.x, r.z) > r.r * 0.8) continue; const far = Math.min(8, dist(p.x, p.z, from.x, from.z)) + w.rng.range(0, 2); if (far > bd) { bd = far; best = p; } }
  m.x = best.x; m.z = best.z;
}
function endChase(w: World, i: Interactable) {
  i.state = 2; const n = i.data.caught as number, need = i.data.need as number, won = n >= need; fx(w, i, won ? 'soul_release' : 'soul_drain', won ? 'spirit' : 'shadow');
  if (won) { storyAll(w, 'event_wisp'); everyone(w, (p) => { giveXp(w, p.id, 50); w.toast(p.id, 'Gefangen! Das Irrlicht schenkt euch einen Segen.', 'epic'); blessing(w, p, { title: 'Segen des Irrlichts' }); }); return; }
  if (n >= someOf(need)) { dropForAll(w, 'essence', 6, i.x, i.z); for (const p of w.players) w.toast(p.id, 'Das Irrlicht entwischt euch, lässt aber etwas Seelenessenz zurück.', 'info'); return; }
  const p = w.players.find((o) => w.isAlive(o)); if (p) stalk(w, p, 'shadeling', Math.min(5, 2 + w.players.length)); for (const o of w.players) w.toast(o.id, 'Zu langsam! Das Irrlicht ist weg, und jetzt greifen Schattlinge an!', 'bad');
}
addEvent({
  id: 'will_o_wisp', name: 'Das Irrlicht', room: 'event', weight: 3, regions: ['woods', 'sanctum'],
  place(s) { s.paint(2.6, GROUND.moss, 1.2); s.thing('lost_soul', 0, 0.4, { prompt: `Irrlicht jagen (${CHASE.time} s, Lohn: Segen)`, radius: 0.8, data: { event: 'will_o_wisp', caught: 0, need: CHASE.need[0] } }); s.put('stump', -0.2, -1.5); s.put('mushroom_glow', -1.4, -0.7); s.put('mushroom_glow', 1.3, -1); s.put('fern', 2, -0.3); s.put('reeds', -2.3, -1.4); },
  canUse: (_w, i) => i.state === 0,
  use(w, i, a) { i.state = 1; i.prompt = ''; const need = (i.data.need = needOf(w)); memo<Chase>(w, i).t = CHASE.time; leap(w, i, a); for (const p of w.players) w.toast(p.id, `Fangt das Irrlicht ${need}-mal in ${CHASE.time} Sekunden. Bei weniger als ${someOf(need)} kommen Schattlinge.`, 'info'); },
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Chase>(w, i) as Required<Chase>, d = dist(i.x, i.z, m.x, m.z); m.t -= dt; i.data.need = Math.min(i.data.need, needOf(w)); // ging jemand, genügen weniger
    if (i.data.caught >= i.data.need) return endChase(w, i);
    if (d > 0.05) { const v = Math.min(d, 13 * dt); i.x += ((m.x - i.x) / d) * v; i.z += ((m.z - i.z) / d) * v; }
    else { const by = w.players.find((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < CHASE.touch); if (by) { i.data.caught++; fx(w, i, 'wisp_touch', 'spirit', 1.2); if (i.data.caught >= i.data.need) return endChase(w, i); leap(w, i, by); } }
    i.progress = Math.max(0.01, m.t / CHASE.time); if (m.t <= 0) endChase(w, i);
  },
});
