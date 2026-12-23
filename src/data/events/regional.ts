/** Ereignisse, die nur an einem Ort Sinn ergeben: Schwurstein, Flutbecken, Kettenglied, Echo. */
import { GROUND } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { dist } from '../../core/math';
import { dropForAll, giveXp, runEffect, story, storyAll } from '../../sim/world/api';
import { flag, int, num, oneOf } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { isGroup, presentPlayers } from '../../sim/party';
import { EASED, bleed, blessing, centerpiece, everyone, finish, fx, gain, lacks, memo, offer, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Valtheris: der Schwurstein
type Oath = 'stand' | 'thirst' | 'haste';
interface Sworn { oath?: Oath; from?: number; downs?: number; potions?: number; until?: number; done?: boolean }
const HASTE = 75;
const OATHS: Record<Oath, { label: string; vow: string; rooms: number; extra: number; gift: string }> = {
  stand: { label: 'Schwur des Stehens', vow: 'Geh nicht zu Boden, bis zwei weitere Kampfräume geräumt sind.', rooms: 2, extra: 1, gift: 'ein Segen mit einem Rang mehr' },
  thirst: { label: 'Schwur des Durstes', vow: 'Verbrauche keinen Trank, bis zwei weitere Kampfräume geräumt sind.', rooms: 2, extra: 0, gift: 'ein Segen und 1 Trank' },
  haste: { label: 'Schwur der Eile', vow: `Räumt innerhalb von ${HASTE} Sekunden einen weiteren Kampfraum.`, rooms: 1, extra: 0, gift: 'ein Segen' },
};
/** Nur echte Kampfräume zählen für Schwüre, nicht Kämpfe aus Ereignissen und Rätseln. */
const fightRooms = (w: World, cleared: boolean) => w.map.rooms.filter((r) => (r.type === 'combat' || r.type === 'elite' || r.type === 'boss' || r.tags.includes('guarded')) && w.state.run.cleared.includes(r.id) === cleared).length;
const oathDeals = ({ w }: Ctx): Deal[] => (Object.keys(OATHS) as Oath[]).map((id): Deal => { const o = OATHS[id]; return {
  id, label: o.label, tone: 'physical', desc: `${o.vow} Lohn: ${o.gift}. Brichst du den Schwur, erleidest du bis Laufende 8 % mehr Schaden ${EASED}.`, block: () => (fightRooms(w, false) < o.rooms ? 'zu wenige Kampfräume übrig' : null),
  run: ({ a, i }) => { Object.assign(memo<Sworn>(w, i, a.id), { done: true, oath: id, from: fightRooms(w, true), downs: w.lootOf(a.id).downs, potions: a.potions, until: w.state.time + HASTE }); fx(w, i, 'oath', 'arcane'); w.toast(a.id, o.vow, 'info'); story(w, a.id, 'event_oathstone'); },
}; });
addEvent({
  keep: { own: { oath: oneOf(Object.keys(OATHS)), from: int(0, 99), downs: int(0, 1e6), potions: int(0, 99), until: num(0, 1e7), done: flag } },
  id: 'oathstone', name: 'Der Schwurstein', room: 'event', weight: 5, regions: ['valtheris'],
  place(s) { s.paint(3, GROUND.tile, 0.4); centerpiece(s, 'statue'); s.thing('event', 0, 0, { prompt: 'Die Hand auf den Schwurstein legen', hold: 0.6, radius: 1, data: { event: 'oathstone' } }); s.put('banner', -1.9, -0.8); s.put('banner', 1.9, -0.8); s.put('candles', -1.1, 0.9); s.put('candles', 1.1, 0.9); s.put('weapon_rack', 0, -2.1); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast hier schon etwas geschworen. Mehr als ein Schwur geht nicht.')) offer(c, { text: 'An diesem Stein hat die Torwache von Valtheris ihre Eide geleistet. Ein Schwur ist tiefer eingemeißelt als alle anderen: „Ich halte das Tor, bis die Zwei zurückkehren.“ Darunter ist noch Platz.', deals: oathDeals(c), decline: 'Nichts versprechen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, oathDeals); },
  tick(w, i) {
    if (i.state === 2) return; let open = 0, sworn = 0; const cleared = fightRooms(w, true);
    for (const a of w.players) {
      const m = memo<Sworn>(w, i, a.id); if (m.done) sworn++; if (!m.oath) continue; const o = OATHS[m.oath], kept = cleared - m.from! >= o.rooms;
      const broken = m.oath === 'stand' ? a.downed || a.dead || w.lootOf(a.id).downs > m.downs! : m.oath === 'thirst' ? a.potions < m.potions! : !kept && w.state.time > m.until!; if (m.oath === 'thirst') m.potions = Math.max(m.potions!, a.potions);
      if (broken) { m.oath = undefined; runEffect(w, a, 'w_brittle', 0.08); w.toast(a.id, 'Du hast deinen Schwur gebrochen und erleidest 8 % mehr Schaden.', 'bad'); }
      else if (kept && w.isAlive(a)) { m.oath = undefined; if (o.gift.includes('Trank')) a.potions++; giveXp(w, a.id, 60); w.toast(a.id, 'Du hast deinen Schwur gehalten.', 'epic'); blessing(w, a, { extra: o.extra, title: 'Wort gehalten' }); }
      else open++;
    }
    if (!open && (sworn === w.players.length || (isGroup(w) && presentPlayers(w).every((p) => memo<Sworn>(w, i, p.id).done)))) i.state = 2;
  },
});

// ---------------------------------------------------------------- Versunkenes Heiligtum: das Flutbecken
const DIVES = [
  { cost: 0.08, pearls: 2, risk: 0, sight: 'Unter Wasser führt eine Treppe weiter nach unten.' },
  { cost: 0.14, pearls: 4, risk: 0.25, sight: 'Eine Stimme will eure Atemzüge zählen und findet keinen einzigen.' },
  { cost: 0.2, pearls: 6, risk: 0.4, sight: 'Ganz unten liegt die Sonne, klein wie eine Münze. Darauf liegt etwas, das aussieht wie eine Hand.' },
];
const diveDeals = ({ w, a, i }: Ctx): Deal[] => {
  const n = (memo(w, i, a.id).depth ?? 0) as number, d = DIVES[n]; if (!d) return [];
  return [{ id: `dive${n}`, label: ['Hineingreifen', 'Tiefer tauchen', 'Bis auf den Grund'][n]!, tone: 'ice', desc: `Preis: ${Math.round(d.cost * 100)} % deines Höchstlebens. Dafür: ${scaled(w, d.pearls)} Gezeitenperlen${n === 2 ? ' und ein Segen' : ''}.${d.risk ? ` ${Math.round(d.risk * 100)} %: Zwei Ertrunkene folgen dir herauf.` : ''}`, block: lacks.blood(d.cost), run: (c) => {
    memo(w, i, a.id).depth = n + 1; bleed(w, c.a, d.cost); gain(w, c.a, 'tidepearl', scaled(w, d.pearls)); w.status(c.a, 'wet', 6); fx(w, i, 'splash', 'ice', 2); w.toast(c.a.id, d.sight, n === 2 ? 'epic' : 'info');
    if (w.rng.chance(d.risk)) stalk(w, i, 'drowned', 2, 4.5, i.roomId); if (n < 2) return;
    finish(c); story(w, c.a.id, 'event_tide_vision'); blessing(w, c.a, { title: 'Was das Wasser bewahrt' });
  } }];
};
const showDive = (c: Ctx) => { const n = (memo(c.w, c.i, c.a.id).depth ?? 0) as number; offer(c, { text: ['Das Becken ist bis zum Rand voll mit schwarzem Wasser. Als ihr näher kommt, sinkt es um eine Handbreit, und darunter schimmern Perlen.', 'Das Wasser ist wärmer geworden, seit ihr hineingegriffen habt. Weiter unten liegen noch mehr Perlen.', 'Ganz unten auf dem Grund schimmert etwas Goldenes, das hier nicht hingehört.'][Math.min(2, n)]!, deals: diveDeals(c), decline: 'Trocken bleiben' }); };
addEvent({
  keep: { own: { depth: int(0, DIVES.length), done: flag } },
  id: 'tide_basin', name: 'Das Flutbecken', room: 'event', weight: 5, regions: ['sanctum'],
  place(s) { s.paint(3.2, GROUND.shallow, 1); centerpiece(s, 'well'); s.thing('event', 0, 0, { prompt: 'Ins Flutbecken greifen', hold: 0.5, radius: 1.2, data: { event: 'tide_basin' } }); s.put('coral', -2.2, -0.9); s.put('coral', 2.3, -1.1, 0, { scale: 0.8 }); s.put('crystal_blue', 0.5, -2.2); s.put('reeds', -1.4, -2); s.put('candles', 1.6, 0.8); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du warst schon auf dem Grund. Tiefer geht es nicht.')) showDive(c); },
  choose(w, pid, option, i) { const a = w.actor(pid); if (settle(w, pid, option, i, diveDeals) && a && !memo(w, i, pid).done) showDive({ w, a, i }); },
});

// ---------------------------------------------------------------- Aschelande: das glühende Kettenglied
const PULL = 8, SEAR = 0.025, PULLING = 'Kette ziehen';
interface Chain { p?: number; heat?: number }
const chainDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'pull', label: 'Das Glied herausziehen', tone: 'fire', desc: `Haltet die Kette ${PULL} Sekunden lang fest, gemeinsam nur halb so lang. Wer zieht, verliert bis zu ${Math.round(PULL * SEAR * 200)} % seines Höchstlebens, gemeinsam nur die Hälfte, stirbt daran aber nicht. Lohn für jeden: ${scaled(w, 6)} Glutglas und +10 % Schaden bis Laufende.`, block: () => (i.state === 0 ? null : 'die Kette bewegt sich schon'), run: () => { i.state = 1; i.progress = 0; i.hold = PULL; i.prompt = PULLING; Object.assign(memo<Chain>(w, i), { p: 0, heat: 0 }); for (const p of w.players) w.toast(p.id, 'Haltet die Kette fest und lasst nicht los!', 'info'); } },
  { id: 'quench', label: 'Das Glied löschen', tone: 'ice', desc: 'Preis: 1 Trank. Dafür erhält jeder bis Laufende: +24 % Rüstung, +6 % Widerstand.', block: (c) => (i.state === 0 ? lacks.potion(c) : 'zu spät zum Löschen'), run: ({ a }) => { a.potions--; i.state = 2; fx(w, i, 'steam', 'ice', 3); storyAll(w, 'event_chain_link'); everyone(w, (p) => { runEffect(w, p, 'w_ward', 0.12); w.toast(p.id, 'Das Eisen zischt und wird schwarz. Du bist jetzt widerstandsfähiger.', 'good'); }); } },
];
addEvent({
  keep: { all: { p: num(0, 1), heat: num(0, 1) }, live(_w, i, m) { m.p ??= 0; m.heat ??= 0; i.progress = m.p; i.hold = PULL; i.prompt = PULLING; return true; } },
  id: 'glowing_link', name: 'Das glühende Kettenglied', room: 'event', weight: 5, regions: ['ashlands'],
  place(s) { s.paint(3.2, GROUND.ember, 1); centerpiece(s, 'chain_pillar', 0, { scale: 1.2 }); s.thing('event', 0, 0, { prompt: 'Das Kettenglied untersuchen', hold: 0.5, radius: 1.1, data: { event: 'glowing_link' } }); s.put('obsidian', -2.2, -1); s.put('obsidian', 2.3, -0.8, 0.5, { scale: 0.8 }); s.put('lava_vent', 0.6, -2.4); s.put('rubble', -1.7, 0.7, 0, { scale: 0.8 }); },
  use(w, i, a) {
    if (i.state === 0) { const c = { w, a, i }; return offer(c, { text: 'Vor euch steckt ein Kettenglied halb im Boden, so groß wie ein Tor. Es ist hundert Jahre alt und glüht noch immer. Die Kette muss einmal senkrecht in den Himmel geführt haben.', deals: chainDeals(c), decline: 'Die Finger davon lassen' }); }
    i.state = 2; fx(w, i, 'chain_break', 'fire', 5); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.6 }); storyAll(w, 'event_chain_link'); dropForAll(w, 'emberglass', 6, i.x, i.z);
    everyone(w, (p) => { runEffect(w, p, 'w_might', 0.1); giveXp(w, p.id, 50); w.toast(p.id, 'Das Kettenglied löst sich. Weit oben hört ihr es klirren.', 'epic'); });
  },
  choose(w, pid, option, i) { settle(w, pid, option, i, chainDeals); },
  /** Zug geht beim Loslassen nur langsam verloren; wer zieht, verbrennt sich. */
  tick(w, i, dt) {
    if (i.state !== 1) return; const m = memo<Chain>(w, i) as Required<Chain>, held = i.progress > m.p; m.p = held ? i.progress : Math.max(0, m.p - dt * 0.04); i.progress = m.p; if (!held || (m.heat += dt) < 0.5) return; m.heat = 0;
    for (const p of w.players) if (w.isAlive(p) && p.mem.interactHeld && dist(p.x, p.z, i.x, i.z) < i.radius + 1.6 && p.hp > p.stats.maxHp * 0.1) { const v = Math.min(SEAR, p.hp / p.stats.maxHp - 0.1); bleed(w, p, v); }
  },
});

// ---------------------------------------------------------------- Zitadelle: das Echo der Zwei
const echoDeals = ({ w, i }: Ctx): Deal[] => [
  { id: 'hold', label: '„Wir halten.“', tone: 'shadow', desc: `Du allein, bis Laufende: +36 % Rüstung, +9 % Widerstand, aber −20 % Erholung von Ausdauer und Energie ${EASED}.`, run: (c) => { finish(c); runEffect(w, c.a, 'w_ward', 0.18); runEffect(w, c.a, 'w_weary', 0.2); story(w, c.a.id, 'event_echo_hold'); w.toast(c.a.id, '„Ja, genau so. Nur noch ein bisschen. Nur noch hundert Jahre.“', 'bad'); } },
  { id: 'release', label: '„Wir lassen los.“', tone: 'spirit', desc: 'Du allein: Gib alle deine Tränke her (mindestens 1). Dafür: ein Segen mit einem Rang mehr.', block: lacks.potion, run: (c) => { finish(c); c.a.potions = 0; story(w, c.a.id, 'event_echo_release'); blessing(w, c.a, { extra: 1, title: 'Leere Hände' }); } },
  { id: 'together', label: 'Schweigend beieinanderstehen', tone: 'good', desc: `${isGroup(w) ? 'Alle müssen nah bei dir sein.' : 'Dein Gefährte muss nah bei dir sein.'} Alle werden voll geheilt, jeder erhält +10 % Höchstleben bis Laufende. Das geht nur einmal, dann verstummt das Echo.`, block: ({ a }) => (isGroup(w) ? (presentPlayers(w).every((h) => h === a || (w.isAlive(h) && dist(h.x, h.z, a.x, a.z) < 5)) ? null : 'nicht alle sind bei dir') : w.heroes.some((h) => h !== a && w.isAlive(h) && dist(h.x, h.z, a.x, a.z) < 5) || w.heroes.length === 1 ? null : 'dein Gefährte ist zu weit weg'), run: () => {
    i.state = 2; for (const p of w.players) runEffect(w, p, 'w_vigor', 0.1); for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp); storyAll(w, 'event_echo_together'); fx(w, i, 'echo_rest', 'spirit', 6); for (const p of w.players) w.toast(p.id, 'Das Echo atmet erleichtert auf und verstummt.', 'epic');
  } },
];
addEvent({
  keep: { own: { done: flag } },
  id: 'echo_of_two', name: 'Das Echo der Zwei', room: 'event', weight: 5, regions: ['citadel'],
  place(s) { s.paint(3.2, GROUND.corrupted, 0.8); centerpiece(s, 'eclipse_shard', 0, { scale: 1.3 }); s.thing('event', 0, 0, { prompt: 'Den Stimmen antworten', hold: 0.6, radius: 1, data: { event: 'echo_of_two' } }); s.put('statue_broken', -2.1, -1.1, 0.5); s.put('statue_broken', 2.1, -1.1, -0.5); s.put('crystal_violet', 0, -2.4); s.put('candles', -1.1, 1); s.put('candles', 1.1, 1); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon geantwortet. Jetzt warten die Stimmen auf die anderen.')) offer(c, { speaker: 'Eure eigenen Stimmen', text: '„Halt fest.“ – „Ich halte doch.“ – „Bist du noch da?“ – „Ja, ich bin da.“ Es sind eure eigenen Stimmen, nur müde und hundert Jahre älter. Dann bemerken sie euch. „Und ihr? Haltet ihr auch noch fest?“', deals: echoDeals(c), decline: 'Nicht antworten' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, echoDeals); },
});
