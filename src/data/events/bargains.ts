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
  ...[i.data.a, i.data.b].map((n: number, k): Deal => { const b = BANES[n]!; return { id: `bane${k}`, label: k ? 'Den kalten Kelch leeren' : 'Den Dornenkranz tragen', tone: 'shadow', desc: `Segen mit einem Rang mehr. Dafür bis Laufende: ${b.text}.`, run: (c) => { finish(c); runEffect(w, c.a, b.id, b.value); story(w, c.a.id, 'event_cursed_shrine'); fx(w, i, 'curse_bind', 'shadow'); w.toast(c.a.id, `Das wirst du so schnell nicht los: ${b.text}.`, 'bad'); blessing(w, c.a, { extra: 1, title: 'Ein dunkler Segen' }); } }; }),
  { id: 'gold', label: 'Mit Gold bezahlen', desc: `Preis: ${price(w, 80)} Gold. Dafür: ein gewöhnlicher Segen ohne Nachteil.`, block: lacks.gold(price(w, 80)), run: (c) => { finish(c); payRes(w, c.a, 'gold', price(w, 80)); blessing(w, c.a, { title: 'Ein gekaufter Segen' }); } },
];
addEvent({
  keep: { own: { done: flag } },
  id: 'cursed_shrine', name: 'Der verfluchte Schrein', room: 'event', weight: 3,
  place(s) { const a = s.rng.int(0, BANES.length - 1), b = (a + s.rng.int(1, BANES.length - 1)) % BANES.length; s.paint(2.8, GROUND.corrupted, 1); s.thing('cursed_shrine', 0, 0, { prompt: 'Am verfluchten Schrein knien', hold: 0.6, radius: 1, data: { event: 'cursed_shrine', a, b } }); s.put('candles', -1.4, 0.5); s.put('candles', 1.4, 0.5); s.put('roots', -2, -1.3); s.put('roots', 2.1, -1.2); s.put('skull_pile', 0.9, -1.8); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Der Schrein hat dir schon geantwortet.')) offer(c, { text: 'An diesem Schrein hat jemand so lange gebetet, bis nicht mehr die Göttin zuhörte, sondern etwas anderes. Es gibt euch starke Segen, aber es will dafür immer etwas von euch behalten.', deals: shrineDeals(c), decline: 'Aufstehen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, shrineDeals); },
});

// ---------------------------------------------------------------- Die Seelenwaage
const scaleDeals = (x: Ctx): Deal[] => {
  const { w } = x, res = REGION_RESOURCE[w.state.spec.regionId as Exclude<RegionId, 'hub'>], weigh = (fn: (c: Ctx) => void) => (c: Ctx) => { finish(c); fn(c); fx(w, c.i, 'scales_tip', 'arcane', 2); };
  return [
    { id: 'potion', label: 'Ein Trank gegen einen Segen', desc: 'Preis: 1 Trank. Dafür: wähle einen Segen.', tone: 'spirit', block: lacks.potion, run: weigh(({ a }) => { a.potions--; blessing(w, a, { title: 'Die Waage neigt sich' }); }) },
    { id: 'life', label: 'Leben für Beute', desc: `Preis: 10 % Höchstleben bis Laufende. Dafür: ${scaled(w, 12)} Seelenessenz und ${scaled(w, 5)} Rohstoffe dieser Gegend.`, tone: 'fire', run: weigh(({ a }) => { runEffect(w, a, 'w_frail', 0.1); gain(w, a, 'essence', scaled(w, 12)); gain(w, a, res, scaled(w, 5)); }) },
    { id: 'gold', label: 'Gold gegen Eisen', desc: `Preis: ${price(w, 60)} Gold. Dafür bis Laufende: +20 % Rüstung, +5 % Widerstand.`, tone: 'physical', block: lacks.gold(price(w, 60)), run: weigh(({ a }) => { payRes(w, a, 'gold', price(w, 60)); runEffect(w, a, 'w_ward', 0.1); }) },
    { id: 'memory', label: 'Erinnerung gegen Klarheit', desc: `Preis: ${memoryText(x, 0.25)}. Dafür: Fähigkeiten laden bis Laufende 8 % schneller.`, tone: 'arcane', block: lacks.memory, run: weigh((c) => { forget(c, 0.25); runEffect(w, c.a, 'w_haste', 0.08); }) },
  ];
};
addEvent({
  keep: { own: { done: flag } },
  id: 'soul_scales', name: 'Die Seelenwaage', room: 'event', weight: 2.5,
  place(s) { s.paint(2.6, GROUND.tile, 0.4); centerpiece(s, 'altar'); s.thing('event', 0, 0, { prompt: 'An die Waage treten', radius: 1, data: { event: 'soul_scales' } }); s.put('chain_pillar', -2.3, -1); s.put('chain_pillar', 2.3, -1); s.put('candles', -1.2, 0.8); s.put('urn', 1.3, 0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Du hast hier schon etwas hineingelegt.')) offer(c, { text: 'Eine alte Waage hängt an rostigen Ketten. In der einen Schale liegt etwas Dunkles, die andere ist leer. Wer etwas hineinlegt, bekommt etwas dafür, aber jeder nur einmal.', deals: scaleDeals(c), decline: 'Nichts auflegen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, scaleDeals); },
});

// ---------------------------------------------------------------- Der flüsternde Obelisk: Rätsel
/** Antwort 0 ist richtig; gemischt wird je Spieler. */
const RIDDLES: { q: string; a: [string, string, string] }[] = [
  { q: '„Ich stehe hinter dir, solange etwas vor dir brennt. Lösch die Flamme, und du suchst mich vergebens. Was bin ich?“', a: ['Dein Schatten', 'Dein Feind', 'Dein Gewissen'] },
  { q: '„Man legt mich über ein Kind, wenn es friert, und schlägt mich am Morgen wieder zurück. Was bin ich?“', a: ['Eine Decke', 'Ein Fluch', 'Ein Leichentuch'] },
  { q: '„Eine Tür hat kein Schloss und geht trotzdem nicht auf. Vor langer Zeit haben zwei angefangen, sie zuzuhalten. Warum ist sie noch immer zu?“', a: ['Weil sie nicht loslassen', 'Weil sie verriegelt ist', 'Weil dahinter nichts ist'] },
  { q: '„Je fester du mich hältst, desto weniger bleibt von mir in deiner Hand. Was bin ich?“', a: ['Sand', 'Eisen', 'Ein Schwur'] },
  { q: '„Die Toten suchen mich und gehen im Kreis. Die Lebenden löschen mich, um zu schlafen. Was bin ich?“', a: ['Das Licht', 'Das Grab', 'Die Stille'] },
  { q: '„Ich gehöre dir, und doch benutzen mich die anderen öfter als du. Aus vierhundert Büchern hat man mich herausgeschnitten. Was bin ich?“', a: ['Ein Name', 'Ein Ende', 'Ein Siegel'] },
  { q: '„Ein Fürst wollte, dass ich niemals ende. Er bekam seinen Willen, und sein Land ging in Flammen auf. Was bin ich?“', a: ['Der Sommer', 'Der Krieg', 'Der Ruhm'] },
  { q: '„Ich bin ein Schatten. Damit es mich gibt, braucht es noch ein Licht und jemanden, der davorsteht. Wie viele sind wir zusammen?“', a: ['Drei', 'Zwei', 'Einer'] },
];
interface Riddle { n?: number; order?: number[]; done?: boolean }
const RIDDLE_PRICE = 0.12;
const riddleOf = ({ w, a, i }: Ctx) => { const m = memo<Riddle>(w, i, a.id); m.n ??= (i.data.riddle + w.players.findIndex((p) => p.id === a.id)) % RIDDLES.length; m.order ??= w.rng.shuffle([0, 1, 2]); return m as Required<Riddle>; };
const riddleDeals = (c: Ctx): Deal[] => {
  const { w } = c, m = riddleOf(c), r = RIDDLES[m.n]!;
  return m.order.map((n, k): Deal => ({ id: `a${k}`, label: r.a[n]!, desc: `Richtig: ein Segen. Falsch: ${RIDDLE_PRICE * 100} % deines Höchstlebens und drei Schattlinge.`, tone: 'arcane', run: (x) => {
    finish(x); fx(w, x.i, n ? 'obelisk_wrong' : 'obelisk_right', n ? 'shadow' : 'arcane');
    if (n) { bleed(w, x.a, RIDDLE_PRICE); stalk(w, x.a, 'shadeling', 3, 5.5, x.i.roomId); w.toast(x.a.id, `„Nein“, flüstert der Stein. „${r.a[0]}.“`, 'bad'); return; }
    giveXp(w, x.a.id, 50); story(w, x.a.id, 'event_obelisk_answer'); blessing(w, x.a, { title: 'Der Stein ist zufrieden' });
  } }));
};
addEvent({
  keep: { own: { n: int(0, RIDDLES.length - 1), order: order(3), done: flag } },
  id: 'whisper_obelisk', name: 'Der flüsternde Obelisk', room: 'event', weight: 2.5,
  place(s) { s.paint(2.6, GROUND.stone, 0.5); centerpiece(s, 'obelisk'); s.thing('event', 0, 0, { prompt: 'Dem Flüstern lauschen', hold: 0.5, radius: 0.9, data: { event: 'whisper_obelisk', riddle: s.rng.int(0, RIDDLES.length - 1) } }); s.ring('rune_stone', 5, 2.5, { from: 1.7, to: 4.6 }); s.put('candles', 1, 0.9); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Der Stein flüstert nicht zweimal mit dir.')) offer(c, { speaker: 'Obelisk', text: RIDDLES[riddleOf(c).n]!.q, deals: riddleDeals(c), decline: 'Schweigen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, riddleDeals); },
});

// ---------------------------------------------------------------- Totenwürfel
const THROWS = 3;
interface Dice { n?: number; /** Wurf um sich selbst ist vergeben */ soul?: boolean; done?: boolean }
const BETS = [{ id: 'even', stake: 30, win: 60, p: 0.5, label: 'Gerade Zahl' }, { id: 'long', stake: 40, win: 160, p: 0.28, label: 'Drei Schädel' }];
const thrown = (c: Ctx, won: boolean, text: string) => { const m = memo<Dice>(c.w, c.i, c.a.id); m.n = (m.n ?? 0) + 1; c.w.toast(c.a.id, text, won ? 'good' : 'bad'); fx(c.w, c.i, won ? 'dice_win' : 'dice_lose', won ? 'spirit' : 'shadow', 1.5); if (m.n >= THROWS) finish(c); };
const diceDeals = ({ w, a, i }: Ctx): Deal[] => [
  ...BETS.map((b): Deal => { const stake = price(w, b.stake), win = Math.round(stake * (b.win / b.stake)); return { id: b.id, label: `${b.label}: ${stake} Gold`, desc: `${Math.round(b.p * 100)} %: du bekommst ${win} Gold. Sonst ist der Einsatz weg.`, block: lacks.gold(stake), run: (c) => { payRes(w, c.a, 'gold', stake); const won = w.rng.chance(b.p); if (won) gain(w, c.a, 'gold', win); thrown(c, won, won ? `Gewonnen! Du bekommst ${win} Gold.` : 'Verloren. Dein Einsatz ist weg.'); } }; }),
  { id: 'soul', label: 'Einen Wurf um dich selbst', tone: 'shadow', desc: 'Nur einmal. 55 %: wähle einen Segen. Sonst: −8 % Höchstleben bis Laufende.', block: () => (memo<Dice>(w, i, a.id).soul ? 'dich hast du schon gesetzt' : null), run: (c) => { memo<Dice>(w, i, c.a.id).soul = true; const won = w.rng.chance(0.55); if (won) blessing(w, c.a, { title: 'Gewonnen, diesmal' }); else runEffect(w, c.a, 'w_frail', 0.08); thrown(c, won, won ? 'Gewonnen! Das Skelett schiebt dir einen Segen zu.' : 'Verloren. Du fühlst dich auf einmal schwächer.'); } },
];
const showDice = (c: Ctx) => { const left = THROWS - (memo<Dice>(c.w, c.i, c.a.id).n ?? 0); offer(c, { text: `Am Tisch sitzt ein Skelett mit einem Würfelbecher in der Hand. Es nickt euch zu, als hättet ihr gestern erst zusammen gespielt. Würfe übrig: ${left}.`, deals: diceDeals(c), decline: 'Nicht spielen' }); };
addEvent({
  keep: { own: { n: int(0, THROWS), soul: flag, done: flag } },
  id: 'bone_dice', name: 'Totenwürfel', room: 'event', weight: 2.5,
  place(s) { s.paint(2.4, GROUND.dirt, 1); centerpiece(s, 'table'); s.thing('event', 0, 0, { prompt: 'An den Würfeltisch setzen', radius: 0.9, data: { event: 'bone_dice' } }); s.put('bones', 0, -1.2); s.put('skull_pile', 1.5, -0.8); s.put('candles', -1, -0.7); s.put('barrel', -1.9, -0.9); s.put('lantern', 1.6, 0.6); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Das Skelett hat den Becher umgedreht. Für dich ist Schluss.')) showDice(c); },
  choose(w, pid, option, i) { const a = w.actor(pid); if (settle(w, pid, option, i, diceDeals) && a && option !== 'soul' && !memo(w, i, pid).done) showDice({ w, a, i }); },
});

// ---------------------------------------------------------------- Brunnen ohne Grund
const healPair = (w: World) => { for (const h of w.heroes) if (w.isAlive(h)) w.heal(null, h, h.stats.maxHp); };
const wellDeals = (x: Ctx): Deal[] => {
  const { w } = x, wish = (fn: (c: Ctx) => void, text: string) => (c: Ctx) => { finish(c); fn(c); fx(w, c.i, 'wish', 'spirit', 2); w.toast(c.a.id, text, 'good'); };
  return [
    { id: 'gold', label: 'Gold: der Wunsch nach Kraft', desc: `Preis: ${price(w, 55)} Gold. Dafür bis Laufende: +8 % Schaden.`, block: lacks.gold(price(w, 55)), run: wish(({ a }) => { payRes(w, a, 'gold', price(w, 55)); runEffect(w, a, 'w_might', 0.08); }, 'Du hörst kein Platschen, aber deine Hände fühlen sich kräftiger an.') },
    { id: 'potion', label: 'Ein Trank: der Wunsch nach Zeit', desc: 'Preis: 1 Trank. Dafür bis Laufende: Fähigkeiten laden 8 % schneller.', tone: 'arcane', block: lacks.potion, run: wish(({ a }) => { a.potions--; runEffect(w, a, 'w_haste', 0.08); }, 'Tief unten läuft eine Uhr wieder an.') },
    { id: 'memory', label: 'Eine Erinnerung: der Wunsch für alle', desc: `Preis: ${memoryText(x, 0.2)}. Dafür: Ihr alle werdet voll geheilt. Jeder erhält bis Laufende +10 % Heilkraft und mehr Energie- und Lebensregeneration.`, tone: 'spirit', block: lacks.memory, run: wish((c) => { forget(c, 0.2); for (const p of w.players) runEffect(w, p, 'w_soul', 0.1); healPair(w); }, 'Du hast etwas vergessen. Aber du weißt noch, für wen.') },
  ];
};
addEvent({
  keep: { own: { done: flag } },
  id: 'bottomless_well', name: 'Brunnen ohne Grund', room: 'event', weight: 2.5, regions: ['woods', 'valtheris', 'sanctum'],
  place(s) { s.paint(2.6, GROUND.stone); centerpiece(s, 'well'); s.thing('event', 0, 0, { prompt: 'In den Brunnen sprechen', radius: 1.2, data: { event: 'bottomless_well' } }); s.put('lantern', -1.8, -0.7); s.put('fern', -1.4, -2); s.put('fern', 1.6, -1.7); s.put('bones', 1.9, 0.4); },
  use(w, i, a) { const c = { w, a, i }; if (!spent(c, 'Deinen Wunsch hat der Brunnen schon erfüllt.')) offer(c, { text: 'Ihr beugt euch über den Rand. Im Wasser spiegeln sich Sterne, aber eure Gesichter nicht. Wer hier etwas hineinwirft, darf sich etwas wünschen. Den Aufprall hört man nie.', deals: wellDeals(c), decline: 'Zurücktreten' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, wellDeals); },
});
