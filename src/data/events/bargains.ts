/** Stille Entscheidungen: Preise, Fragen und Wetten. Jeder Spieler entscheidet für sich. */
import { GROUND, REGION_RESOURCE } from '../../contracts/ids';
import type { RegionId } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { giveXp, runEffect, story } from '../../sim/world/api';
import { flag, int, order } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { BANES, bleed, blessing, centerpiece, finish, forget, fx, gain, lacks, memo, memoryText, offer, payRes, price, scaled, settle, spent, stalk, type Ctx, type Deal } from './kit';

// ---------------------------------------------------------------- Verfluchter Schrein
const shrineDeals = ({ w, i }: Ctx): Deal[] => [
  ...[i.data.a, i.data.b].map((n: number, k): Deal => { const b = BANES[n]!; return { id: `bane${k}`, label: k ? 'Aus dem Kelch trinken' : 'Den Dornenkranz aufsetzen', tone: 'shadow', desc: `Segen mit einem Rang mehr. Dafür bis Laufende: ${b.text}.`, run: (c) => { finish(c); runEffect(w, c.a, b.id, b.value); story(w, c.a.id, 'event_cursed_shrine'); fx(w, i, 'curse_bind', 'shadow'); w.toast(c.a.id, `Der Schrein hat dich verflucht: ${b.text} bis Laufende.`, 'bad'); blessing(w, c.a, { extra: 1, title: 'Ein starker Segen' }); } }; }),
  { id: 'gold', label: 'Mit Gold bezahlen', desc: `Preis: ${price(w, 80)} Gold. Dafür: ein gewöhnlicher Segen ohne Nachteil.`, block: lacks.gold(price(w, 80)), run: (c) => { finish(c); payRes(w, c.a, 'gold', price(w, 80)); blessing(w, c.a, { title: 'Ein gekaufter Segen' }); } },
];
addEvent({
  keep: { own: { done: flag } },
  id: 'cursed_shrine', name: 'Der verfluchte Schrein', room: 'event', weight: 3,
  place(s) { const a = s.rng.int(0, BANES.length - 1), b = (a + s.rng.int(1, BANES.length - 1)) % BANES.length; s.paint(2.8, GROUND.corrupted, 1); s.thing('cursed_shrine', 0, 0, { prompt: 'Am verfluchten Schrein knien', hold: 0.6, radius: 1, data: { event: 'cursed_shrine', a, b } }); s.put('candles', -1.4, 0.5); s.put('candles', 1.4, 0.5); s.put('roots', -2, -1.3); s.put('roots', 2.1, -1.2); s.put('skull_pile', 0.9, -1.8); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast hier schon einen Segen bekommen.')) offer(c, { text: 'Dieser Schrein ist verflucht. Er gibt euch einen besonders starken Segen, aber dafür habt ihr bis Laufende einen Nachteil. Wer mit Gold bezahlt, bekommt einen gewöhnlichen Segen ohne Nachteil.', deals: shrineDeals(c), decline: 'Aufstehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, shrineDeals); },
});

// ---------------------------------------------------------------- Die Seelenwaage
const scaleDeals = (x: Ctx): Deal[] => {
  const { w } = x, res = REGION_RESOURCE[w.state.spec.regionId as Exclude<RegionId, 'hub'>], weigh = (fn: (c: Ctx) => void) => (c: Ctx) => { finish(c); fn(c); fx(w, c.i, 'scales_tip', 'arcane', 2); };
  return [
    { id: 'potion', label: 'Ein Trank gegen einen Segen', desc: 'Preis: 1 Trank. Dafür: wähle einen Segen.', tone: 'spirit', block: lacks.potion, run: weigh(({ a }) => { a.potions--; blessing(w, a, { title: 'Getauscht gegen einen Trank' }); }) },
    { id: 'life', label: 'Leben gegen Beute', desc: `Preis: 10 % Höchstleben bis Laufende. Dafür: ${scaled(w, 12)} Seelenessenz und ${scaled(w, 5)} Rohstoffe dieser Gegend.`, tone: 'fire', run: weigh(({ a }) => { runEffect(w, a, 'w_frail', 0.1); gain(w, a, 'essence', scaled(w, 12)); gain(w, a, res, scaled(w, 5)); }) },
    { id: 'gold', label: 'Gold gegen Rüstung', desc: `Preis: ${price(w, 60)} Gold. Dafür bis Laufende: +20 % Rüstung, +5 % Widerstand.`, tone: 'physical', block: lacks.gold(price(w, 60)), run: weigh(({ a }) => { payRes(w, a, 'gold', price(w, 60)); runEffect(w, a, 'w_ward', 0.1); }) },
    { id: 'memory', label: 'Erfahrung gegen schnellere Fähigkeiten', desc: `Preis: ${memoryText(x, 0.25)}. Dafür: Fähigkeiten laden bis Laufende 8 % schneller.`, tone: 'arcane', block: lacks.memory, run: weigh((c) => { forget(c, 0.25); runEffect(w, c.a, 'w_haste', 0.08); }) },
  ];
};
addEvent({
  keep: { own: { done: flag } },
  id: 'soul_scales', name: 'Die Seelenwaage', room: 'event', weight: 2.5,
  place(s) { s.paint(2.6, GROUND.tile, 0.4); centerpiece(s, 'altar'); s.thing('event', 0, 0, { prompt: 'An die Waage treten', radius: 1, data: { event: 'soul_scales' } }); s.put('chain_pillar', -2.3, -1); s.put('chain_pillar', 2.3, -1); s.put('candles', -1.2, 0.8); s.put('urn', 1.3, 0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast hier schon getauscht.')) offer(c, { text: 'Das ist eine verzauberte Waage. Legt ihr etwas in die Schale, bekommt ihr dafür etwas anderes. Jeder von euch darf einmal tauschen.', deals: scaleDeals(c), decline: 'Nicht tauschen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, scaleDeals); },
});

// ---------------------------------------------------------------- Der flüsternde Obelisk: Rätsel
/** Antwort 0 ist richtig; gemischt wird je Spieler. */
const RIDDLES: { q: string; a: [string, string, string] }[] = [
  { q: 'Bei Licht laufe ich dir überall hinterher, im Dunkeln bin ich weg. Was bin ich?', a: ['Dein Schatten', 'Dein Hund', 'Dein Gegner'] },
  { q: 'Nachts liege ich auf dir und halte dich warm. Was bin ich?', a: ['Eine Decke', 'Ein Kissen', 'Ein Hut'] },
  { q: 'Ich habe vier Beine und kann trotzdem nicht laufen. Was bin ich?', a: ['Ein Tisch', 'Ein Pferd', 'Ein Fisch'] },
  { q: 'Je mehr man von mir wegnimmt, desto größer werde ich. Was bin ich?', a: ['Ein Loch', 'Ein Berg', 'Ein Brot'] },
  { q: 'Ich gehöre dir, aber die anderen benutzen mich öfter als du. Was bin ich?', a: ['Dein Name', 'Deine Schuhe', 'Dein Bett'] },
  { q: 'Ich trockne dich ab und werde dabei selbst nass. Was bin ich?', a: ['Ein Handtuch', 'Eine Wolke', 'Ein Fluss'] },
  { q: 'Wer hat die Sonne an die Zitadelle gekettet?', a: ['Fürst Karhaz', 'Der Hohle Hirsch', 'Reesa'] },
  { q: 'Wie viele Splitter der Sonne braucht ihr, um die Zitadelle zu öffnen?', a: ['Vier', 'Zwei', 'Zehn'] },
];
interface Riddle { n?: number; order?: number[]; done?: boolean }
const RIDDLE_PRICE = 0.12;
const riddleOf = ({ w, a, i }: Ctx) => { const m = memo<Riddle>(w, i, a.id); m.n ??= (i.data.riddle + w.players.findIndex((p) => p.id === a.id)) % RIDDLES.length; m.order ??= w.rng.shuffle([0, 1, 2]); return m as Required<Riddle>; };
const riddleDeals = (c: Ctx): Deal[] => {
  const { w } = c, m = riddleOf(c), r = RIDDLES[m.n]!;
  return m.order.map((n, k): Deal => ({ id: `a${k}`, label: r.a[n]!, desc: `Richtig: Du bekommst einen Segen. Falsch: Du verlierst ${RIDDLE_PRICE * 100} % deines Höchstlebens, und drei Schattlinge greifen an.`, tone: 'arcane', run: (x) => {
    finish(x); fx(w, x.i, n ? 'obelisk_wrong' : 'obelisk_right', n ? 'shadow' : 'arcane');
    if (n) { bleed(w, x.a, RIDDLE_PRICE); stalk(w, x.a, 'shadeling', 3, 5.5, x.i.roomId); w.toast(x.a.id, `Falsch. Die richtige Antwort war: ${r.a[0]}.`, 'bad'); return; }
    giveXp(w, x.a.id, 50); story(w, x.a.id, 'event_obelisk_answer'); blessing(w, x.a, { title: 'Richtig geantwortet' });
  } }));
};
addEvent({
  keep: { own: { n: int(0, RIDDLES.length - 1), order: order(3), done: flag } },
  id: 'whisper_obelisk', name: 'Der flüsternde Obelisk', room: 'event', weight: 2.5,
  place(s) { s.paint(2.6, GROUND.stone, 0.5); centerpiece(s, 'obelisk'); s.thing('event', 0, 0, { prompt: 'Dem Flüstern lauschen', hold: 0.5, radius: 0.9, data: { event: 'whisper_obelisk', riddle: s.rng.int(0, RIDDLES.length - 1) } }); s.ring('rune_stone', 5, 2.5, { from: 1.7, to: 4.6 }); s.put('candles', 1, 0.9); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Der Obelisk stellt jedem nur eine Frage.')) offer(c, { text: `Aus dem Stein kommt eine leise Stimme. Sie stellt dir eine Frage: „${RIDDLES[riddleOf(c).n]!.q}“`, deals: riddleDeals(c), decline: 'Nicht antworten' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, riddleDeals); },
});

// ---------------------------------------------------------------- Totenwürfel
const THROWS = 3;
interface Dice { n?: number; /** Wurf um sich selbst ist vergeben */ soul?: boolean; done?: boolean }
const BETS = [{ id: 'even', stake: 30, win: 60, p: 0.5, label: 'Gerade Zahl' }, { id: 'long', stake: 40, win: 160, p: 0.28, label: 'Drei Schädel' }];
const thrown = (c: Ctx, won: boolean, text: string) => { const m = memo<Dice>(c.w, c.i, c.a.id); m.n = (m.n ?? 0) + 1; c.w.toast(c.a.id, text, won ? 'good' : 'bad'); fx(c.w, c.i, won ? 'dice_win' : 'dice_lose', won ? 'spirit' : 'shadow', 1.5); if (m.n >= THROWS) finish(c); };
const diceDeals = ({ w, a, i }: Ctx): Deal[] => [
  ...BETS.map((b): Deal => { const stake = price(w, b.stake), win = Math.round(stake * (b.win / b.stake)); return { id: b.id, label: `${b.label}: ${stake} Gold`, desc: `${Math.round(b.p * 100)} %: Du bekommst ${win} Gold. Sonst ist der Einsatz weg.`, block: lacks.gold(stake), run: (c) => { payRes(w, c.a, 'gold', stake); const won = w.rng.chance(b.p); if (won) gain(w, c.a, 'gold', win); thrown(c, won, won ? `Gewonnen! Du bekommst ${win} Gold.` : 'Verloren. Dein Einsatz ist weg.'); } }; }),
  { id: 'soul', label: 'Um deine Gesundheit würfeln', tone: 'shadow', desc: 'Nur einmal. 55 %: Du wählst einen Segen. Sonst: −8 % Höchstleben bis Laufende.', block: () => (memo<Dice>(w, i, a.id).soul ? 'das geht nur einmal' : null), run: (c) => { memo<Dice>(w, i, c.a.id).soul = true; const won = w.rng.chance(0.55); if (won) blessing(w, c.a, { title: 'Gewonnen!' }); else runEffect(w, c.a, 'w_frail', 0.08); thrown(c, won, won ? 'Gewonnen! Du bekommst einen Segen.' : 'Verloren. Du hast bis Laufende 8 % weniger Höchstleben.'); } },
];
const showDice = (c: Ctx) => { const left = THROWS - (memo<Dice>(c.w, c.i, c.a.id).n ?? 0); offer(c, { text: `Ein Skelett sitzt am Tisch und schüttelt seinen Würfelbecher. Es will mit euch um Gold spielen. Du darfst höchstens dreimal würfeln. Würfe übrig: ${left}.`, deals: diceDeals(c), decline: 'Nicht spielen' }); };
addEvent({
  keep: { own: { n: int(0, THROWS), soul: flag, done: flag } },
  id: 'bone_dice', name: 'Totenwürfel', room: 'event', weight: 2.5,
  place(s) { s.paint(2.4, GROUND.dirt, 1); centerpiece(s, 'table'); s.thing('event', 0, 0, { prompt: 'An den Würfeltisch setzen', radius: 0.9, data: { event: 'bone_dice' } }); s.put('bones', 0, -1.2); s.put('skull_pile', 1.5, -0.8); s.put('candles', -1, -0.7); s.put('barrel', -1.9, -0.9); s.put('lantern', 1.6, 0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast schon dreimal gewürfelt. Mehr geht hier nicht.')) showDice(c); },
  choose(w, pid, option, i) { const a = w.actor(pid); if (settle(w, pid, option, i, diceDeals) && a && option !== 'soul' && !memo(w, i, pid).done) showDice({ w, a, i }); },
});

// ---------------------------------------------------------------- Wunschbrunnen
const healPair = (w: World) => { for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp); };
const wellDeals = (x: Ctx): Deal[] => {
  const { w } = x, wish = (fn: (c: Ctx) => void, text: string) => (c: Ctx) => { finish(c); fn(c); fx(w, c.i, 'wish', 'spirit', 2); w.toast(c.a.id, text, 'good'); };
  return [
    { id: 'gold', label: 'Gold für mehr Schaden', desc: `Preis: ${price(w, 55)} Gold. Dafür bis Laufende: +8 % Schaden.`, block: lacks.gold(price(w, 55)), run: wish(({ a }) => { payRes(w, a, 'gold', price(w, 55)); runEffect(w, a, 'w_might', 0.08); }, 'Dein Wunsch geht in Erfüllung: +8 % Schaden bis Laufende.') },
    { id: 'potion', label: 'Ein Trank für schnellere Fähigkeiten', desc: 'Preis: 1 Trank. Dafür bis Laufende: Fähigkeiten laden 8 % schneller.', tone: 'arcane', block: lacks.potion, run: wish(({ a }) => { a.potions--; runEffect(w, a, 'w_haste', 0.08); }, 'Dein Wunsch geht in Erfüllung: Deine Fähigkeiten laden bis Laufende 8 % schneller.') },
    { id: 'memory', label: 'Erfahrung für eine Heilung für alle', desc: `Preis: ${memoryText(x, 0.2)}. Dafür: Ihr alle werdet voll geheilt. Jeder erhält bis Laufende +10 % Heilkraft und mehr Energie- und Lebensregeneration.`, tone: 'spirit', block: lacks.memory, run: wish((c) => { forget(c, 0.2); for (const p of w.players) runEffect(w, p, 'w_soul', 0.1); healPair(w); }, 'Dein Wunsch geht in Erfüllung: Ihr seid alle voll geheilt.') },
  ];
};
addEvent({
  keep: { own: { done: flag } },
  id: 'bottomless_well', name: 'Der Wunschbrunnen', room: 'event', weight: 2.5, regions: ['woods', 'valtheris', 'sanctum'],
  place(s) { s.paint(2.6, GROUND.stone); centerpiece(s, 'well'); s.thing('event', 0, 0, { prompt: 'Zum Wunschbrunnen gehen', radius: 1.2, data: { event: 'bottomless_well' } }); s.put('lantern', -1.8, -0.7); s.put('fern', -1.4, -2); s.put('fern', 1.6, -1.7); s.put('bones', 1.9, 0.4); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Deinen Wunsch hat der Brunnen schon erfüllt.')) offer(c, { text: 'Das ist ein Wunschbrunnen. Werft etwas hinein, und er erfüllt euch einen Wunsch. Jeder von euch hat einen Wunsch frei.', deals: wellDeals(c), decline: 'Nichts hineinwerfen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, wellDeals); },
});
