/** Dinge an den Rastplätzen der Kette hinauf, die die Schmiede dort stehen gelassen haben. Je Rastplatz eines; mit jeder Runde steht es wieder bereit (sim/world/climb). */
import { GROUND } from '../../contracts/ids';
import type { Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { giveXp, xpFor, runEffect, storyAll } from '../../sim/world/api';
import { addBurden, dropBurden } from '../../sim/world/climb/burdens';
import { hasMark } from '../../sim/world/climb/perks';
import { flag } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import type { Stage } from '../../sim/world/gen/stage';
import { BURDENS, burdenOf, LEG } from '../chain';
import { dayRoute, offersAt } from '../climb';
import { SEA_READY } from '../stages';
import { blessing, centerpiece, everyone, finish, fx, lacks, offer, payRes, price, scaled, settle, spent, type Ctx, type Deal } from './kit';

const IN: ['skychain'] = ['skychain'];
/** Strecken ohne Last, die am Rastplatz auf dieser Höhe zur Wahl stehen werden; am festen Tag die eine, die alle steigen */
const ahead = (w: World, h: number) => { const k = w.state.run.climb, seed = w.state.spec.seed, rest = Math.floor(h / LEG); return k?.day ? [{ route: dayRoute(seed, rest) }] : offersAt(seed, rest, h, k?.route, k?.burdens ?? [], w.players.some((p) => hasMark(p, 'spyglass'))).filter((o) => !o.burden); };
/** Pause der Kette: so viele Glieder lang zieht sie nur halb so oft */ export const LULL = LEG;
/** `radius` richtet sich nach dem Körper des Dings, sonst käme man nicht heran */
const spot = (s: Stage, event: string, prompt: string, radius: number) => { s.paint(2.4, GROUND.tile, 0.4); s.thing('event', 0, 0, { prompt, hold: 0.5, radius, data: { event } }); };
const own = (c: Ctx, text: string) => { finish(c); storyAll(c.w, `event_${c.i.data.event}`); c.w.toast(c.a.id, text, 'good'); };
const both = (w: World, i: Interactable, text: string) => { i.state = 2; storyAll(w, `event_${i.data.event}`); for (const p of w.players) w.toast(p.id, text, 'good'); };
function simple(id: string, name: string, prompt: string, text: string, decline: string, used: string, deals: (c: Ctx) => Deal[], place: (s: Stage) => void, radius = 1.1) {
  addEvent({ id, name, room: 'event', weight: 3, regions: IN, keep: { own: { done: flag } }, place(s) { place(s); spot(s, id, prompt, radius); }, use(w, i, a) { const c = { w, a, i }; if (!spent(c, used)) offer(c, { text, deals: deals(c), decline }); }, choose(w, pid, option, i) { settle(w, pid, option, i, deals); } });
}

// ---------------------------------------------------------------- Arnulfs Wetterbuch
simple('chain_book', 'Das Wetterbuch', 'Im Wetterbuch lesen', SEA_READY ? 'Arnulf schreibt hier jede Nacht auf, was er von oben sieht. Auf der letzten Seite steht: „Der Nebel über dem Meer hat Löcher bekommen. Dahinter brennen Lichter. Wer wohnt denn da draußen?“'
  : 'Arnulf schreibt hier jede Nacht auf, was er von oben sieht. Auf der letzten Seite steht: „Unten in der Zuflucht brennt wieder Licht. Erst war es eine Laterne, jetzt sind es zwanzig.“', 'Das Buch zuklappen', 'Du hast das Buch schon gelesen.', ({ w, a }) => [
  { id: 'sea', label: 'Alles über die Lichter lesen', tone: 'arcane', desc: `Du allein: ${xpFor(w, a.id, 70)} Erfahrung.`, run: (c) => { giveXp(w, c.a.id, 70); own(c, SEA_READY ? 'Die Lichter stehen in einer Reihe, wie Häuser an einem Hafen.' : 'Arnulf hat jede Laterne einzeln gezählt.'); } },
  { id: 'plan', label: 'Den Arbeitsplan abschreiben', tone: 'neutral', desc: 'Du allein: Du erfährst, welche Strecken ohne Last am nächsten Rastplatz beginnen, und bekommst 1 Trank, der im Buch versteckt war.', run: (c) => { const h = w.state.run.climb?.height ?? 0; c.a.potions++; own(c, `Der Plan sagt: Am nächsten Rastplatz geht es weiter über ${ahead(w, h + LEG).map((o) => `„${o.route.name}“`).join(' oder ')}.`); } },
], (s) => { centerpiece(s, 'lectern'); s.put('book_pile', -1.7, -0.6); s.put('candles', 1.4, -0.4); s.put('crate', 2.2, -1.4, 0.3); });

// ---------------------------------------------------------------- Der Korb am Seil
simple('chain_basket', 'Der Korb am Seil', 'In den Korb schauen', 'An einem langen Seil hängt ein Korb. Unten steht Reesa und zieht. Auf dem Zettel steht: „Legt etwas hinein, dann schicken wir euch etwas hinauf!“', 'Nichts hineinlegen', 'Dein Korb ist schon unterwegs.', ({ w }) => [
  { id: 'gold', label: 'Gold hineinlegen', tone: 'good', desc: `Preis: ${price(w, 60)} Gold. Dafür: 2 Tränke.`, block: lacks.gold(price(w, 60)), run: (c) => { payRes(w, c.a, 'gold', price(w, 60)); c.a.potions += 2; own(c, 'Der Korb kommt mit zwei Tränken zurück. (+2 Tränke)'); } },
  { id: 'potion', label: 'Einen Trank hinunterschicken', tone: 'spirit', desc: 'Preis: 1 Trank. Dafür: wähle einen Segen. Unten in der Zuflucht ist gerade jemand krank.', block: lacks.potion, run: (c) => { c.a.potions--; own(c, 'Im Korb liegt ein Dankesbrief.'); blessing(w, c.a, { title: 'Dank von unten' }); } },
], (s) => { centerpiece(s, 'crate', 0.2); s.put('bell_rope', 0.9, -1.1); s.put('sacks', -1.8, -0.9); s.put('barrel', 1.9, -0.8); });

// ---------------------------------------------------------------- Der Schleifstein
simple('chain_whet', 'Der große Schleifstein', 'Den Schleifstein drehen', 'Frauke schleift hier ihre Meißel. Neben dem Stein steht eine Sammelbüchse: „Für neue Handschuhe“. Jeder von euch darf einmal schleifen.', 'Nichts schleifen', 'Deine Ausrüstung ist schon fertig.', ({ w }) => [
  { id: 'edge', label: 'Die Waffe schärfen', tone: 'physical', desc: `Preis: ${price(w, 70)} Gold. Dafür bis Laufende: +5 % Schaden.`, block: lacks.gold(price(w, 70)), run: (c) => { payRes(w, c.a, 'gold', price(w, 70)); runEffect(w, c.a, 'w_might', 0.05); own(c, 'Deine Waffe ist wieder richtig scharf: +5 % Schaden.'); fx(w, c.i, 'fix_spark', 'fire', 2); } },
  { id: 'plate', label: 'Die Rüstung ausbeulen', tone: 'physical', desc: `Preis: ${price(w, 70)} Gold. Dafür bis Laufende: +16 % Rüstung, +4 % Widerstand.`, block: lacks.gold(price(w, 70)), run: (c) => { payRes(w, c.a, 'gold', price(w, 70)); runEffect(w, c.a, 'w_ward', 0.08); own(c, 'Deine Rüstung sitzt wieder: +16 % Rüstung, +4 % Widerstand.'); fx(w, c.i, 'fix_spark', 'fire', 2); } },
], (s) => { centerpiece(s, 'millstone'); s.put('weapon_rack', 0, -2, 0); s.put('urn', 2.4, 0); }, 1.9);

// ---------------------------------------------------------------- Eintopf für die Schicht
simple('chain_stew', 'Eintopf für die Schicht', 'An den Topf treten', 'Auf dem Herd steht ein großer Topf Linseneintopf. Daneben liegt ein Zettel in Arnulfs Schrift: „Wer arbeitet, muss essen. Auch die da unten.“', 'Keinen Hunger', 'Du bist schon satt.', ({ w }) => [
  { id: 'eat', label: 'Einen Teller essen', tone: 'good', desc: 'Du allein: Du wirst voll geheilt und erhältst +5 % Höchstleben bis Laufende.', run: (c) => { runEffect(w, c.a, 'w_vigor', 0.05); w.heal(null, c.a, c.a.stats.maxHp); own(c, 'Das schmeckt wie bei Brannoc: +5 % Höchstleben.'); } },
  { id: 'fill', label: 'Etwas in die Flasche füllen', tone: 'neutral', desc: 'Du allein: 1 Trank. Er riecht nach Linsen, wirkt aber genauso.', run: (c) => { c.a.potions++; own(c, 'Linsen helfen gegen fast alles. (+1 Trank)'); } },
], (s) => { centerpiece(s, 'cold_forge'); s.put('table', 0, 2.1, 0); s.put('firewood', -2.1, -0.7); s.put('barrel', 2, -0.8); });

// ---------------------------------------------------------------- Die Pausenglocke
simple('chain_bell', 'Die Pausenglocke', 'Am Glockenseil stehen', 'Läutet diese Glocke, machen die Leute an den Winden Pause. Die Schmiede arbeiten trotzdem weiter, denn nachts lässt die Kette sie nicht los.', 'Nicht läuten', 'Die Leute an den Winden machen schon Pause.', ({ w, a, i }) => [
  { id: 'ring', label: 'Zur Pause läuten', tone: 'good', desc: `Preis: 1 Trank. Dafür für alle: Auf den nächsten ${LULL} Gliedern zieht die Kette nur halb so oft an. An den Ambossen hilft das nicht.`, block: lacks.potion, run: ({ a }) => { a.potions--; if (w.mem.climb) w.mem.climb.lull = (w.state.run.climb?.height ?? 0) + LULL; fx(w, i, 'bolt_loose', 'fire', 6); both(w, i, 'Die Glocke läutet zur Pause. Die Winden stehen still.'); } },
  { id: 'polish', label: 'Die Glocke putzen', tone: 'neutral', desc: `Du allein: ${xpFor(w, a.id, 40)} Erfahrung. Auf der Glocke steht der Name von Brannocs Urgroßvater.`, run: (c) => { giveXp(w, c.a.id, 40); own(c, 'Auf der Glocke steht: „Für Arnulf und Frauke. Macht auch mal Pause.“'); } },
], (s) => { centerpiece(s, 'bell_frame'); s.put('fur_rug', -1.9, 0.4); s.put('fur_rug', 1.9, 0.3, 0.4); }, 2);

// ---------------------------------------------------------------- Die Lastwinde
const same = ({ w }: Ctx) => (w.state.run.climb?.day ? 'heute tragen alle dieselben Lasten' : null);
simple('chain_winch', 'Die Lastwinde', 'Die Winde ansehen', 'Mit dieser Winde ziehen die Gesellen schwere Lasten hinauf. Ihr könnt eine Last hier abstellen oder noch eine mitnehmen. Das gilt für euch alle.', 'Die Winde in Ruhe lassen', 'Die Winde steht wieder still.', ({ w, i }) => [
  { id: 'drop', label: 'Eine Last abstellen', tone: 'good', desc: `Für alle: ${w.state.run.climb?.burdens.length ? `Die Last „${burdenOf(w.state.run.climb.burdens[0]!).name}“ fällt weg` : 'Eine Last fällt weg'}, damit auch ihr Aufschlag auf euren Lohn.`, block: (c) => same(c) ?? (w.state.run.climb?.burdens.length ? null : 'ihr tragt keine Last'), run: () => { const b = dropBurden(w); both(w, i, `Ihr stellt die Last ab: ${b ? burdenOf(b).name : ''}.`); } },
  { id: 'load', label: 'Noch eine Last mitnehmen', tone: 'bad', desc: 'Für alle: eine weitere Last mit ihrem Aufschlag auf den Lohn. Dafür wählt jeder von euch einen Segen.', block: (c) => same(c) ?? (!w.state.run.climb || w.state.run.climb.burdens.length >= BURDENS.length ? 'mehr könnt ihr nicht tragen' : null), run: () => { addBurden(w); both(w, i, 'Die Winde zieht an. Jetzt habt ihr mehr zu tragen.'); everyone(w, (p) => blessing(w, p, { title: 'Dank der Gesellen' })); } },
  { id: 'oil', label: 'Die Winde ölen', tone: 'physical', desc: 'Du allein: Du findest eine Dose Fett für deine Gelenke. Bis Laufende: +3 % Angriffstempo und etwas schnellere Beine.', run: (c) => { runEffect(w, c.a, 'w_swift', 0.03); own(c, 'Jetzt quietscht nichts mehr: +3 % Angriffstempo und etwas schnellere Beine.'); } },
], (s) => { centerpiece(s, 'gearwork'); s.put('chain_link', -2.2, -1, 0.4); s.put('crate', 2.1, -1, 0.2); });
