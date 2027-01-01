/** Händler: der Wanderhändler tauscht gegen fast alles, der Stand ohne Händler verlässt sich auf Ehrlichkeit. */
import { compose, runEffect, startFight, story, waveBudget } from '../../sim/world/api';
import { flag, some } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { GROUND } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';
import { EASED, blessing, centerpiece, depthOf, finish, forget, fx, gain, greet, lacks, memo, memoryText, offer, payRes, price, scaled, settle, spent, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Der Wanderhändler
interface Purse { stock?: string[]; sold?: string[] }
const purse = (c: Ctx) => { const m = memo<Purse>(c.w, c.i, c.a.id); m.stock ??= c.w.rng.shuffle(GOODS.map((g) => g.id)).slice(0, 4); m.sold ??= []; return m as Required<Purse>; };
type Good = Omit<Deal, 'block' | 'run' | 'desc'> & { cost(c: Ctx): string; gift(c: Ctx): string; lack?(c: Ctx): string | null; trade(c: Ctx): void };
const GOODS: Good[] = [
  { id: 'years', label: 'Ein Segen für etwas Leben', cost: () => '8 % Höchstleben bis Laufende', gift: () => 'wähle einen Segen', trade: ({ w, a }) => { runEffect(w, a, 'w_frail', 0.08); blessing(w, a, { title: 'Ein Segen vom Wanderhändler' }); } },
  { id: 'home', label: 'Volle Heilung für Erfahrung', cost: (c) => memoryText(c, 0.25), gift: () => 'volle Heilung und +8 % Höchstleben bis Laufende', lack: lacks.memory, trade: (c) => { const { w, a } = c; forget(c, 0.25); runEffect(w, a, 'w_vigor', 0.08); w.heal(null, a, a.stats.maxHp); } },
  { id: 'friend', label: 'Ein starker Segen für viel Erfahrung', cost: (c) => memoryText(c, 0.45), gift: () => 'wähle einen Segen mit einem Rang mehr', lack: lacks.memory, trade: (c) => { forget(c, 0.45); blessing(c.w, c.a, { extra: 1, title: 'Ein starker Segen vom Wanderhändler' }); } },
  { id: 'eye', label: 'Zielwasser', cost: () => '1 Trank', gift: () => '+6 % kritische Trefferchance bis Laufende', lack: lacks.potion, trade: ({ w, a }) => { a.potions--; runEffect(w, a, 'w_focus', 0.06); } },
  { id: 'breath', label: 'Schnelle, aber anstrengende Stiefel', cost: () => `bis Laufende 15 % weniger Erholung von Ausdauer und Energie ${EASED}`, gift: () => '+10 % Angriffstempo und +6 % Lauftempo bis Laufende', trade: ({ w, a }) => { runEffect(w, a, 'w_weary', 0.15); runEffect(w, a, 'w_swift', 0.1); } },
  { id: 'skin', label: 'Eclipse-Splitter, etwas giftig', cost: () => `bis Laufende 8 % mehr erlittener Schaden ${EASED}`, gift: ({ w }) => `${scaled(w, 3)} Eclipse-Splitter`, trade: ({ w, a }) => { runEffect(w, a, 'w_brittle', 0.08); gain(w, a, 'shards', scaled(w, 3)); } },
  { id: 'flask', label: 'Ein Heiltrank', cost: ({ w }) => `${price(w, 45)} Gold`, gift: () => '1 Trank', lack: (c) => lacks.gold(price(c.w, 45))(c), trade: ({ w, a }) => { payRes(w, a, 'gold', price(w, 45)); a.potions++; } },
  { id: 'clock', label: 'Eine Zauberuhr', cost: ({ w }) => `${price(w, 90)} Gold`, gift: () => '+8 % Abklingzeitverkürzung bis Laufende', lack: (c) => lacks.gold(price(c.w, 90))(c), trade: ({ w, a }) => { payRes(w, a, 'gold', price(w, 90)); runEffect(w, a, 'w_haste', 0.08); } },
];
const PATTER: { text: string; tone: Tone }[] = [
  { tone: 'happy', text: 'Willkommen! Sucht euch etwas aus. Bei jedem Stück steht, was es kostet und was ihr dafür bekommt.' },
  { tone: 'happy', text: 'Vielen Dank! Darf es noch etwas sein?' },
  { tone: 'laugh', text: 'Noch etwas? Ihr seid heute meine besten Kunden! Gut, ihr seid auch die einzigen.' },
];
const wares = (c: Ctx): Deal[] => {
  const p = purse(c);
  return p.stock.map((id) => { const g = GOODS.find((o) => o.id === id)!; return { id, label: g.label, desc: `Preis: ${g.cost(c)}. Dafür: ${g.gift(c)}.`, tone: g.tone, block: (x) => (p.sold.includes(id) ? 'schon verkauft' : g.lack?.(x) ?? null), run: (x) => { p.sold.push(id); g.trade(x); fx(x.w, x.i, 'trade', 'shadow', 1.5); story(x.w, x.a.id, 'event_faceless_merchant'); if (!BOON_GOODS.includes(id)) /* dort steht gleich die Wahl im Bild */ x.w.toast(x.a.id, `Getauscht: ${g.gift(x)}.`, 'good'); } }; });
};
const showWares = (c: Ctx) => offer(c, { kind: 'merchant', speaker: 'Wanderhändler', who: 'merchant', ...PATTER[Math.min(PATTER.length - 1, purse(c).sold.length)]!, deals: wares(c), decline: 'Den Handel beenden' });

addEvent({
  keep: { own: { met: flag, stock: some(GOODS.map((g) => g.id), 4), sold: some(GOODS.map((g) => g.id), 4) } },
  id: 'faceless_merchant', name: 'Der Wanderhändler', room: 'merchant', weight: 3,
  place(s) {
    s.paint(2.8, GROUND.stone, 0.8); s.thing('merchant', 0, 0, { prompt: 'Mit dem Händler sprechen', radius: 0.9, data: { event: 'faceless_merchant' } });
    s.put('cart', -2.1, -1.5, 0.5); s.put('table', 1.7, -0.9, -0.2); s.put('lantern', -1.5, 0.5); s.put('candles', 1.3, 0.4); s.put('crate', 2.9, -1.7, 0.4); s.put('urn', 0.5, -1.8);
  },
  use(w, i, a) { const c = { w, a, i }; if (!greet(c, 'merchant', true)) showWares(c); },
  // Nach einem Kauf bleibt der Laden offen – außer eine Segenauswahl steht an.
  choose(w, pid, option, i) { if (settle(w, pid, option, i, wares) && !BOON_GOODS.includes(option)) showWares({ w, a: w.actor(pid)!, i }); },
});
const BOON_GOODS = ['years', 'friend'];

// ---------------------------------------------------------------- Der Stand ohne Händler: Ehrlichkeit bringt am Ende einen Segen
const STEAL_RISK = 0.5, CAUGHT = 0.1;
interface Shopper { bought?: string[]; done?: boolean }
const shelf = (): (Good & { base: number })[] => [
  { id: 'salve', base: 40, label: 'Trank im Tonkrug', gift: () => '1 Trank', cost: ({ w }) => `${price(w, 40)} Gold`, trade: ({ a }) => { a.potions++; } },
  { id: 'patch', base: 65, label: 'Flicken für die Rüstung', gift: () => '+24 % Rüstung und +6 % Widerstand bis Laufende', cost: ({ w }) => `${price(w, 65)} Gold`, trade: ({ w, a }) => runEffect(w, a, 'w_ward', 0.12) },
  { id: 'whetstone', base: 75, label: 'Wetzstein für die Waffe', gift: () => '+8 % Schaden bis Laufende', cost: ({ w }) => `${price(w, 75)} Gold`, trade: ({ w, a }) => runEffect(w, a, 'w_might', 0.08) },
];
const stall = (c: Ctx): Deal[] => {
  const m = memo<Shopper>(c.w, c.i, c.a.id), bought = (m.bought ??= []), left = shelf().filter((g) => !bought.includes(g.id));
  return [
    ...shelf().map((g): Deal => ({ id: g.id, label: g.label, desc: `Lege ${g.cost(c)} in die Schale. Dafür: ${g.gift(c)}.`, block: (x) => (bought.includes(g.id) ? 'schon genommen' : lacks.gold(price(x.w, g.base))(x)), run: (x) => { payRes(x.w, x.a, 'gold', price(x.w, g.base)); bought.push(g.id); g.trade(x); if (bought.length === 3) { finish(x); x.w.toast(x.a.id, 'Du hast alles ehrlich bezahlt. Dafür bekommst du einen Segen.', 'good'); blessing(x.w, x.a, { title: 'Ehrlich bezahlt' }); } } })),
    { id: 'steal', label: 'Alles stehlen', tone: 'bad', desc: `Du nimmst alles mit, was noch daliegt, ohne zu bezahlen. ${Math.round(STEAL_RISK * 100)} %: Der Händler bemerkt es. Dann greift eine Elite mit Gefolge an, und du verlierst ${CAUGHT * 100} % Höchstleben bis Laufende.`, block: () => (left.length ? null : 'nichts mehr da'), run: (x) => {
      for (const g of left) { bought.push(g.id); g.trade(x); } finish(x);
      if (!x.w.rng.chance(STEAL_RISK)) return x.w.toast(x.a.id, 'Niemand hat dich erwischt. Du hast alles gestohlen, was noch dalag.', 'info');
      runEffect(x.w, x.a, 'w_frail', CAUGHT); for (const p of x.w.players) x.w.toast(p.id, 'Der Händler hat den Diebstahl bemerkt und schickt seine Wachen!', 'bad');
      const d = depthOf(x.w, x.i); startFight(x.w, x.i.roomId, { kind: 'ambush', waves: [compose(x.w, waveBudget(x.w, d, 0.8), d, 1)] });
    } },
  ];
};
const showStall = (c: Ctx) => offer(c, { kind: 'merchant', text: 'Auf dem Tisch liegen drei Waren, aber der Händler ist nicht da. Auf einem Zettel steht: „Bitte legt das Gold in die Schale. Wer alles drei kauft, bekommt einen Segen dazu.“', deals: stall(c), decline: 'Alles liegen lassen' });
addEvent({
  keep: { own: { bought: some(shelf().map((g) => g.id)), done: flag } },
  id: 'honest_stall', name: 'Der Stand ohne Händler', room: 'merchant', weight: 2,
  place(s) {
    s.paint(2.8, GROUND.dirt, 0.8); centerpiece(s, 'table'); s.thing('event', 0, 0, { prompt: 'Waren ansehen', radius: 0.9, data: { event: 'honest_stall' } });
    s.put('banner', -1.6, -1.1); s.put('crate', 1.7, -0.9, 0.3); s.put('barrel', 2.4, -1.5); s.put('lantern', 1.3, 0.5); s.put('candles', -1.3, 0.4); s.put('urn', -2.4, -1.5);
  },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Für dich liegt hier nichts mehr auf dem Tisch.')) showStall(c); },
  choose(w, pid, option, i) { const a = w.actor(pid); if (settle(w, pid, option, i, stall) && a && !memo(w, i, pid).done) showStall({ w, a, i }); },
});
