/** Prüfstand: rechnet Kämpfe gegen Vergleichbares und sagt in Worten, was herauskam. */
import type { BalancePart, FightPlan, FightResult, Series } from '../balance/game';
import type { KindId, Rivals } from './game';

export interface Verdict { tone: 'good' | 'warn' | 'bad'; text: string }
export interface Report { title: string; verdicts: Verdict[]; table: { name: string; mine?: true; cells: string[] }[]; heads: string[]; fights: number }
const middle = (l: number[]) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2]! : (s[n / 2 - 1]! + s[n / 2]!) / 2) : 0; }, mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const de = (v: number, d = 0) => v.toFixed(d).replace('.', ','), times = (r: number) => (r >= 1 ? `${de(r, 1)}-mal so viel` : `nur ${de(r * 100)} % so viel`);
export const SEEDS = [11, 23, 37, 41];

/** Kämpfe, die für diesen Eintrag zu rechnen sind; der erste gehört ihm selbst */
export function plansFor(kind: KindId, id: string, v: Rivals): FightPlan[] {
  const base: FightPlan = { cls: v.cls as 'guardian', level: v.level, difficulty: 'wanderer', region: v.region as 'woods', foes: [], companion: null, heroes: 1, gear: 1, skill: 'normal', limit: 90 }, yard = { ...base, foes: [{ id: 'lost', n: 3 }], still: true, limit: 40 };
  if (kind === 'ability') { const wear = (x: string) => ({ abilities: [x, x, x, x], ultimate: x }); return [...[id, ...v.ids].map((x): FightPlan => ({ ...yard, wear: wear(x) })), { ...yard, wear: { mute: true } }]; }
  if (kind === 'weapon') return [id, ...v.ids].map((x) => ({ ...yard, wear: { weapon: x, mute: true } }));
  if (kind === 'class') return [id, ...v.ids].map((x) => ({ ...base, cls: x as 'guardian', foes: [{ id: 'lost', n: 3 }, { id: 'shadow_hunter', n: 1 }, { id: 'ruin_archer', n: 1 }], limit: 120 }));
  return [id, ...v.ids].map((x) => ({ ...base, foes: [{ id: x, n: v.n }], /* Wer jeden Angriff liest, sieht keinen Unterschied */ skill: kind === 'boss' ? 'normal' : 'novice', limit: kind === 'boss' ? 240 : 120 }));
}
const lost = (r: FightResult) => 1 - r.left + r.downs;
/** Wertet aus. Schwellen sind bewusst weit: Kämpfe streuen. */
export function judge(kind: KindId, id: string, name: string, v: Rivals, all: readonly Series[]): Report {
  const mine = all[0]!, out: Verdict[] = [], say = (tone: Verdict['tone'], text: string) => out.push({ tone, text }), fault = all.flatMap((s) => s.faults)[0], names = [name, ...v.ids.map((x) => v.names[x] ?? x)], rows = all.slice(0, names.length), fights = all.reduce((n, s) => n + s.results.length, 0); if (fault) say('bad', `Ein Kampf brach ab: ${fault}`);
  if (!mine.results.length) return { title: name, verdicts: out.length ? out : [{ tone: 'bad', text: 'Es kam kein Kampf zustande.' }], table: [], heads: [], fights };
  if (kind === 'ability' || kind === 'weapon') {
    const dps = rows.map((s) => mean(s.results.map((r) => r.dps))), floor = kind === 'ability' ? mean(all[names.length]?.results.map((r) => r.dps) ?? [0]) : 0, plus = dps.map((d) => Math.max(0, d - floor)), typical = middle(plus.slice(1).filter((x) => x > floor * 0.03)), r = typical > 0 ? plus[0]! / typical : 0;
    if (kind === 'ability' && plus[0]! < Math.max(1, floor * 0.03)) say('warn', 'Sie macht keinen messbaren Schaden. Heilung, Schutz und Zustände misst der Prüfstand nicht: Probiere sie in der Arena aus.');
    else if (!typical) say('good', 'Im Spiel gibt es nichts Vergleichbares mit Schaden.'); else if (r > 2) say('bad', `Viel zu stark: macht ${times(r)} Schaden wie Vergleichbares.`); else if (r > 1.45) say('warn', `Recht stark: macht ${times(r)} Schaden wie Vergleichbares.`); else if (r < 0.45) say('bad', `Zu schwach: macht ${times(r)} Schaden wie Vergleichbares.`); else if (r < 0.7) say('warn', `Eher schwach: macht ${times(r)} Schaden wie Vergleichbares.`); else say('good', 'Passt: macht etwa so viel Schaden wie Vergleichbares.');
    return { title: name, verdicts: out, heads: [kind === 'ability' ? 'Schaden je Sekunde, den sie dazugibt' : 'Schaden je Sekunde'], table: names.map((n, i) => ({ name: n, ...(i ? {} : { mine: true as const }), cells: [de(plus[i] ?? 0)] })), fights };
  }
  const won = rows.map((s) => mean(s.results.map((r) => (r.won ? 1 : 0)))), time = rows.map((s) => mean(s.results.map((r) => r.time))), hurt = rows.map((s) => mean(s.results.map(lost))), typicalT = middle(time.slice(1)), typicalH = Math.max(0.05, middle(hurt.slice(1))), table = names.map((n, i) => ({ name: n, ...(i ? {} : { mine: true as const }), cells: [`${de((won[i] ?? 0) * 100)} %`, `${de(time[i] ?? 0)} s`, `${de((hurt[i] ?? 0) * 100)} %`] })), heads = ['Siege', 'Dauer', 'verlorenes Leben'];
  if (kind === 'class') {
    if (won[0]! < middle(won.slice(1)) - 0.4) say('bad', 'Zu schwach: Sie verliert Kämpfe, die andere Klassen gewinnen.'); const r = typicalT > 0 ? time[0]! / typicalT : 1; if (r < 0.55) say('bad', `Viel zu stark: Sie braucht nur ${de(r * 100)} % der Zeit anderer Klassen.`); else if (r < 0.75) say('warn', 'Recht stark: Sie ist deutlich schneller fertig als andere Klassen.'); else if (r > 1.8) say('bad', `Zu schwach: Sie braucht ${de(r, 1)}-mal so lange wie andere Klassen.`); else if (r > 1.35) say('warn', 'Eher schwach: Sie braucht spürbar länger als andere Klassen.');
    if (hurt[0]! > typicalH * 2 && hurt[0]! > 0.5) say('warn', 'Sie steckt viel ein: mehr als doppelt so viel wie andere Klassen.'); if (!out.length) say('good', 'Passt zu den anderen Klassen.'); return { title: name, verdicts: out, table, heads, fights };
  }
  const h = hurt[0]! / typicalH, t = typicalT > 0 ? time[0]! / typicalT : 1, worst = mine.results.reduce((a, b) => ((b.worst ?? 0) > (a.worst ?? 0) ? b : a)), quick = v.moves.filter((m) => m.windup < 0.35 && m.dmg >= 0.5);
  if (won[0] === 0 && middle(won.slice(1)) > 0) say('bad', 'Unfair: Der Bot verliert jeden Kampf, gegen Vergleichbares gewinnt er.'); else if (h > 2.2 && hurt[0]! > 0.4) say('bad', `Viel zu stark: Er kostet ${times(h)} Leben wie Vergleichbares.`); else if (h > 1.5 && hurt[0]! > 0.25) say('warn', `Recht stark: Er kostet ${times(h)} Leben wie Vergleichbares.`); else if (typicalH > 0.12 && h < 0.35 && t < 0.8) say('bad', 'Zu schwach: Er ist schnell besiegt und tut kaum weh.'); else if (typicalH > 0.12 && h < 0.3) say('warn', 'Harmlos: Er tut kaum weh.');
  if (t > 2) say('bad', `Zu zäh: Der Kampf dauert ${de(t, 1)}-mal so lange wie gegen Vergleichbares.`); else if (t > 1.5) say('warn', 'Recht zäh: Der Kampf dauert deutlich länger als gegen Vergleichbares.'); else if (t < 0.4) say('warn', 'Er fällt sehr schnell.');
  if ((worst.worst ?? 0) > 0.6) say('bad', `Unfair: Ein einziger Treffer kostet ${de(worst.worst! * 100)} % des Lebens.`); else if ((worst.worst ?? 0) > 0.4) say('warn', `Ein einziger Treffer kostet ${de(worst.worst! * 100)} % des Lebens. Kündige ihn lange genug an.`);
  for (const m of quick.slice(0, 3)) say(m.dmg >= 1 ? 'bad' : 'warn', `${m.dmg >= 1 ? 'Unfair: ' : ''}„${m.name}“ holt nur ${de(m.windup, 2)} s aus. Darauf kann kaum jemand reagieren.`); if (!v.moves.length) say('bad', 'Er hat keine Fähigkeit und kann niemanden treffen.');
  if (!out.length) say('good', 'Passt: etwa so schwer wie Vergleichbares.'); return { title: name, verdicts: out, table, heads, fights };
}
export async function bench(part: BalancePart, kind: KindId, id: string, name: string, v: Rivals, sections: Record<string, object>, progress: (done: number, all: number) => void, stop: AbortSignal): Promise<Report> { const plans = plansFor(kind, id, v), seeds = kind === 'boss' ? SEEDS.slice(0, 3) : SEEDS; return judge(kind, id, name, v, await part.simulate(plans.map((plan) => ({ plan, sections })), seeds, progress, stop)); }
