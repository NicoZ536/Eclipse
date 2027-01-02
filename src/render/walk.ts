/**
 * Laufprobe des Messblatts (`?messen`): Was kostet beim Laufen? Im gewöhnlichen Spiel wird diese Datei nicht geladen.
 *
 * Die Figur läuft immer dieselbe Strecke hin und zurück. Je Abschnitt ruht ein Teil der Arbeit, und jeder Abschnitt beginnt mit denselben Reglerständen. Drei Runden in verschobener, abwechselnd umgekehrter Folge:
 * Wärme und Takt der Grafikeinheit treffen so alle gleich, und der Unterschied zwischen den Runden fällt aus dem Vergleich heraus. „Laufen wie im Spiel“ kommt je Runde zweimal dran, weil sich alles daran misst.
 * Hier stehen Ablauf und Auswertung; was ruht und wie die Figur läuft, regelt app/walker.ts.
 */
import { blame, skipped, Spread, throttle } from './motion';
import { middle } from './trial';

export type Part = 'stehen' | 'laufen' | 'karte' | 'anzeige' | 'uploads' | 'schatten' | 'boden' | 'rand' | 'punkte' | 'regler' | 'finger';
/** Name im Bericht und wie das Gemessene im Ergebnissatz heißt */
export const PARTS: Record<Part, readonly [string, string]> = {
  laufen: ['laufen wie im Spiel', ''], stehen: ['stehen', ''], karte: ['laufen, kleine Karte malt nicht neu', 'das Neumalen der kleinen Karte'], anzeige: ['laufen, Oberfläche ruht ganz', 'die Oberfläche (Anzeigen samt kleiner Karte)'],
  uploads: ['laufen, ohne neue Uploads', 'das Hochladen geänderter Puffer und Texturen'], schatten: ['laufen, ohne Schattenneubau', 'der Neubau der Schattenkarte'], boden: ['laufen, Boden ohne Vorabdruck', 'der Vorabdruck des Bodens'], rand: ['laufen, Dinge am Bildrand ganz', 'das Zuschneiden der Dinge am Bildrand'], punkte: ['laufen, halb so viele Bildpunkte', 'die Zahl der Bildpunkte (Grafikeinheit)'],
  regler: ['laufen, Regler ruhen', 'die Regler für Schärfe und Takt'], finger: ['laufen, Finger auf dem Joystick', 'der Finger auf dem Bildschirm'],
};
const ORDER: readonly Part[] = ['laufen', 'karte', 'anzeige', 'stehen', 'uploads', 'laufen', 'schatten', 'boden', 'punkte', 'rand', 'regler'], ROUNDS = 3, TURN = 4;
/** Sekunden je Abschnitt; die ersten davon zählen nicht (Umstellen, Anlaufen) */ const HOLD = 1.8, SETTLE = 0.6; /** Anlauf vor dem ersten Abschnitt */ const LEAD = 2.2;
/** Mit Finger: länger, damit man ihn auflegen und wegnehmen kann */ const HOLD_FINGER = 3, SETTLE_FINGER = 1.3, FINGER_ROUND: readonly Part[] = ['laufen', 'finger', 'laufen', 'finger'];
/** So viele Bilder braucht ein Abschnitt, so viele Abschnitte ein Teil */ const FRAMES = 5, ENOUGH = 2;
/** So viele Berührungsereignisse je Sekunde gelten als bewegter Finger */ const TOUCHING = 4;
/** Kleinere Unterschiede (ms je Bild) sind im Spiel nicht zu merken und werden nicht als Ursache genannt */ const MATTERS = 0.5;

export interface Leg { part: Part; round: number; from: number; to: number; /** ab hier zählen Bilder */ counts: number }
/** Abschnitte der Reihe nach, Zeiten in Sekunden. Davor läuft die Figur die Strecke einmal ab, damit nichts zum ersten Mal entsteht. `touch`: am Ende noch Finger gegen ohne */
export function legs(touch: boolean): Leg[] {
  const out: Leg[] = []; let t = LEAD; const add = (part: Part, round: number, hold: number, settle: number) => { out.push({ part, round, from: t, to: t + hold, counts: t + settle }); t += hold; };
  for (let r = 0; r < ROUNDS; r++) { const list = ORDER.map((_, i) => ORDER[(i + r * TURN) % ORDER.length]!); if (r % 2) list.reverse(); for (const p of list) add(p, r, HOLD, SETTLE); }
  if (touch) for (const p of FINGER_ROUND) add(p, ROUNDS, HOLD_FINGER, SETTLE_FINGER); return out;
}
export const walkSeconds = (touch: boolean) => legs(touch).at(-1)!.to;

/** Ein gezeichnetes Bild der Probe */
export interface Step { ms: number; cpu: number; goal: number; why: string; scale: number; px: number; sendBytes: number; kind: string }
/** Was ein Abschnitt ergab */
export class Tally {
  frames = 0; time = 0; lost = 0; cpu = 0; scale = 0; px = 0; bytes = 0; hitches = 0; touches = 0; metres = 0; longest = 0; map = 0; readonly gpu: number[] = []; readonly gaps = new Spread(); readonly raw = new Spread(); readonly reasons: string[] = []; private list: number[] = []; private goal = 1000 / 60;
  constructor(readonly leg: Leg) {}
  add(s: Step) {
    const goal = s.goal || 1000 / 60; this.frames++; this.time += s.ms; this.lost += skipped(s.ms, goal); this.list.push(s.ms); this.goal = goal; this.cpu += s.cpu; this.scale += s.scale; this.px += s.px; this.bytes += s.sendBytes; this.gaps.add(s.ms); this.longest = Math.max(this.longest, s.ms);
    if (s.ms > Math.max(24, goal * 1.6)) { this.hitches++; this.reasons.push(blame(s.ms, s.cpu, s.why, s.kind)); }
  }
  /** Mittlerer Bildabstand. Ein einzelner langer Hänger zählt höchstens vier Takte, sonst entschiede er allein; ist das Gerät selbst so langsam, das Dreifache seines üblichen Abstands */
  private get pace() { const top = Math.max(this.goal * 4, [...this.list].sort((a, b) => a - b)[this.list.length >> 1]! * 3); return this.list.reduce((a, v) => a + Math.min(v, top), 0) / this.list.length; }
  /** Mittel je Bild in ms */
  value(of: Metric): number { return !this.frames ? NaN : of === 'bild' ? this.pace : of === 'rechnen' ? this.cpu / this.frames : this.gpu.length >= 3 ? middle(this.gpu) : NaN; }
}
/** Bildabstand, Grafikzeit und eigene Rechenzeit */ export type Metric = 'bild' | 'grafik' | 'rechnen';

/** Zweiseitige t-Verteilung nach Cornish und Fisher, `z` = Wert der Normalverteilung */
const student = (z: number, free: number) => z + (z ** 3 + z) / (4 * free) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * free ** 2);
/** 95 % für alle zehn Vergleiche zusammen (Bonferroni): Sonst fände sich unter zehn gleichen Teilen in vier von zehn Proben ein scheinbar teurer */ const Z = 2.807;

/** Unterschied eines Teils zum normalen Laufen in ms je Bild, mit Unsicherheit. Negativ = ohne ihn geht es schneller */
export interface Effect { diff: number; err: number; n: number }
/**
 * Verglichen wird nur innerhalb einer Runde. Die Streuung stammt aus allen Abschnitten zusammen: Was nach Abzug von Runde und Teil übrig bleibt, ist Zufall.
 */
export function effects(tallies: readonly Tally[], of: Metric): Map<Part, Effect> {
  const got = tallies.map((t) => ({ part: t.leg.part, round: t.leg.round, y: t.value(of) })).filter((s) => Number.isFinite(s.y)), out = new Map<Part, Effect>(), rounds = [...new Set(got.map((s) => s.round))], parts = [...new Set(got.map((s) => s.part))].filter((p) => p !== 'laufen'), mean = (l: readonly { y: number }[]) => l.reduce((a, s) => a + s.y, 0) / l.length;
  const inRound = (part: Part, r: number) => got.filter((s) => s.part === part && s.round === r), diff = new Map<Part, { d: number; w: number; n: number }>([['laufen', { d: 0, w: 0, n: 0 }]]);
  for (const p of parts) { let sum = 0, w = 0, k = 0, n = 0; for (const r of rounds) { const a = inRound(p, r), b = inRound('laufen', r); if (!a.length || !b.length) continue; sum += mean(a) - mean(b); w += 1 / a.length + 1 / b.length; k++; n += a.length; } if (k && n >= ENOUGH) diff.set(p, { d: sum / k, w: w / k ** 2, n }); }
  const used = got.filter((s) => diff.has(s.part)), base = new Map(rounds.map((r) => { const l = used.filter((s) => s.round === r).map((s) => ({ y: s.y - diff.get(s.part)!.d })); return [r, l.length ? mean(l) : 0]; }));
  const free = used.length - diff.size - rounds.length + 1; if (free < 2) return out; const sd = Math.sqrt(used.reduce((a, s) => a + (s.y - diff.get(s.part)!.d - base.get(s.round)!) ** 2, 0) / free);
  for (const [p, { d, w, n }] of diff) if (p !== 'laufen') out.set(p, { diff: d, err: student(Z, free) * sd * Math.sqrt(w), n }); return out;
}

const n1 = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : 'nicht messbar'), signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`, n1c = (v: number) => n1(v).replace('.', ',');
const LABEL: Record<Metric, string> = { bild: 'ms Bildabstand', grafik: 'ms Grafikzeit', rechnen: 'ms Rechenzeit' };
/** Kosten je Teil, teuerster zuerst, nur Belegtes. Der Finger kommt dazu, alles andere fällt weg: Darum zählt dort das andere Vorzeichen */
function costs(of: ReadonlyMap<Part, Effect>) {
  const list = [...of].filter(([p]) => p !== 'stehen').map(([part, e]) => ({ part, cost: part === 'finger' ? e.diff : -e.diff, err: e.err })).filter((c) => c.cost > c.err && c.cost >= MATTERS).sort((a, b) => b.cost - a.cost);
  // Ruht die Oberfläche, malt auch die kleine Karte nicht, und bei halber Bildpunktzahl ruhen auch die Regler: Erklärt das Enthaltene allein schon alles, ist es gemeint
  for (const [part, whole] of [['karte', 'anzeige'], ['regler', 'punkte']] as const) { const inner = list.find((c) => c.part === part), outer = list.find((c) => c.part === whole); if (inner && outer && outer.cost - inner.cost <= outer.err) list.splice(list.indexOf(outer), 1); }
  return list;
}

/** Teile, die selbst Arbeit sparen sollen: wie es ohne sie heißt und ihr Name */ const SAVERS = { boden: ['Boden ohne Vorabdruck', 'Der Vorabdruck'], rand: ['Dinge am Bildrand ganz', 'Das Zuschneiden'] } as const;
/** Hilft oder schadet der Vorabdruck des Bodens, das Zuschneiden am Bildrand? Anders als bei den übrigen Teilen zählen beide Vorzeichen. Es entscheidet der Bildabstand; hängt er am Takt der Anzeige, die Grafikzeit, dann die Rechenzeit */
export function saverVerdict(tallies: readonly Tally[], part: keyof typeof SAVERS): string {
  const [without, name] = SAVERS[part];
  const all = (['bild', 'grafik', 'rechnen'] as const).flatMap((metric) => { const e = effects(tallies, metric).get(part); return e ? [{ ...e, metric }] : []; }), say = (e: (typeof all)[number]) => `${signed(e.diff).replace('.', ',')} ± ${n1c(e.err)} ${LABEL[e.metric]}`;
  if (!all.length) return `${without}: zu wenige Messungen.`; const sure = all.filter((e) => Math.abs(e.diff) > e.err), [first] = sure;
  if (!first) return `${without}: weder schneller noch langsamer belegt (je Bild ${all.map(say).join(', ')}).`;
  const slower = first.diff > 0, rest = sure.slice(1), only = first.metric === 'bild' ? '' : ' An der Bildrate ändert das hier nichts Belegbares.';
  return `${without} ${slower ? 'langsamer' : 'schneller'}: je Bild ${say(first)}${rest.length ? `, dazu ${rest.map(say).join(', ')}` : ''}. ${name} ${slower ? 'hilft' : 'schadet'} hier beim Laufen.${only}`;
}

/** Was kostet am meisten? Genannt wird es nur, wenn der Unterschied größer als die Streuung ist */
export function verdict(tallies: readonly Tally[]): string[] {
  const rate = (p: Part) => { const l = tallies.filter((t) => t.leg.part === p && t.frames); return (l.reduce((a, t) => a + t.frames, 0) * 1000) / l.reduce((a, t) => a + t.time, 0); };
  const gap = effects(tallies, 'bild'), still = gap.get('stehen'), out: string[] = []; if (!gap.size) return ['Zu wenige Messungen für ein Ergebnis.'];
  if (still) { const more = -still.diff; out.push(more > still.err && more >= MATTERS ? `Laufen ist langsamer als Stehen: ${n1c(rate('laufen'))} statt ${n1c(rate('stehen'))} Bilder/s, je Bild ${n1c(more)} ± ${n1c(still.err)} ms mehr.` : `Dass Laufen langsamer ist als Stehen, ist auf dieser Strecke nicht belegt (${n1c(rate('laufen'))} gegen ${n1c(rate('stehen'))} Bilder/s).`); }
  // Entscheidend ist der Bildabstand. Hängt er am Takt der Anzeige, zeigt sich die Last nur in Grafik- oder Rechenzeit: Dann zählt, was sich deutlicher von der Streuung abhebt
  const clear = (c: { cost: number; err: number } | undefined) => (c ? c.cost / Math.max(0.01, c.err) : 0), lists = (['grafik', 'rechnen'] as const).map((metric) => ({ metric: metric as Metric, list: costs(effects(tallies, metric)) })).sort((a, b) => clear(b.list[0]) - clear(a.list[0]));
  for (const { metric, list } of [{ metric: 'bild' as Metric, list: costs(gap) }, ...lists]) {
    const [top, next] = list; if (!top) continue; const say = (c: typeof top) => `${PARTS[c.part][1]} (${n1c(c.cost)} ± ${n1c(c.err)} ${LABEL[metric]} je Bild)`, close = next && top.cost - next.cost <= Math.hypot(top.err, next.err) / Math.SQRT2;
    const speed = metric === 'bild' ? `; ${top.part === 'finger' ? 'mit ihm' : 'ohne das'} ${n1c(rate(top.part))} statt ${n1c(rate('laufen'))} Bilder/s` : '; an der Bildrate ändert das hier nichts Belegbares';
    out.push(`Am meisten kostet beim Laufen ${say(top)}${speed}.`); if (close) out.push(`Nicht sicher davon zu trennen: ${say(next)}.`); return out;
  }
  out.push('Welcher Teil beim Laufen am meisten kostet, ist nicht belegt: Kein Unterschied ist größer als die Streuung.'); return out;
}

/** Bericht der Probe; die ersten Zeilen sind das Ergebnis in Worten */
export function walkText(tallies: readonly Tally[], notes: readonly string[] = [], stopped = ''): string {
  const full = tallies.filter((t) => t.frames >= FRAMES && !(t.leg.part === 'finger' && !fingerDown(t))), by = { bild: effects(full, 'bild'), grafik: effects(full, 'grafik'), rechnen: effects(full, 'rechnen') };
  const rows = (Object.keys(PARTS) as Part[]).map((part) => {
    const l = full.filter((t) => t.leg.part === part), sum = (f: (t: Tally) => number) => l.reduce((a, t) => a + f(t), 0), frames = sum((t) => t.frames), cell = (m: Metric) => { const e = by[m].get(part); return part === 'laufen' ? 'Maßstab' : !e ? '-' : `${signed(e.diff)} ± ${n1(e.err)}${Math.abs(e.diff) > e.err ? '' : ' (nicht belegt)'}`; };
    if (l.length < ENOUGH) return [PARTS[part][0], part === 'finger' ? 'nicht gemessen, kein bewegter Finger auf dem Bildschirm' : 'zu wenige Messungen'].join('\t'); const value = (m: Metric) => { const v = l.map((t) => t.value(m)).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
    return [PARTS[part][0], n1((frames * 1000) / sum((t) => t.time)), `${n1((sum((t) => t.lost) / Math.max(1, frames + sum((t) => t.lost))) * 100)} %`, n1(value('bild')), n1(Math.max(...l.map((t) => t.gaps.at(0.95)))), n1(value('grafik')), n1(value('rechnen')), cell('bild'), cell('grafik'), cell('rechnen'), (sum((t) => t.scale) / frames).toFixed(2), (sum((t) => t.px) / frames).toFixed(2), n1(sum((t) => t.bytes) / 1024 / frames), n1(sum((t) => t.metres)), sum((t) => t.hitches), l.length].join('\t');
  });
  const raw = new Spread(), run = full.filter((t) => t.leg.part === 'laufen'); for (const t of run) t.raw.into(raw); const slow = throttle(raw, middle(run.map((t) => t.value('rechnen'))), middle(run.map((t) => t.value('grafik')).filter(Number.isFinite))), reasons = new Map<string, number>(); for (const t of run) for (const r of t.reasons) reasons.set(r, (reasons.get(r) ?? 0) + 1);
  const ratio = (p: Part) => { const l = full.filter((t) => t.leg.part === p); return l.reduce((a, t) => a + t.px, 0) / l.reduce((a, t) => a + t.frames, 0); }, kept = (ratio('punkte') / ratio('laufen')) ** 2;
  const held = tallies.filter((t) => t.leg.part !== 'finger' && t.touches / (t.leg.to - t.leg.counts) > TOUCHING).length;
  return ['Laufprobe: dieselbe Strecke, je Abschnitt ruht ein Teil', ...(stopped ? [stopped] : []), ...verdict(full), ...(['boden', 'rand'] as const).filter((p) => full.some((t) => t.leg.part === p)).map((p) => saverVerdict(full, p)), ...(slow ? [`Beim Laufen: ${slow}`] : []), ...(held ? [`In ${held} Abschnitten ohne Fingerprobe lag ein bewegter Finger auf dem Bildschirm.`] : []), ...(kept > 0.6 ? [`Die Bildpunkte ließen sich nur auf ${Math.round(kept * 100)} % senken, nicht auf die Hälfte: Das Bild ist schon fast so grob wie erlaubt.`] : []), ...notes,
    ['Abschnitt', 'Bilder/s', 'ausgelassen', 'Bildabstand ms', '95 %', 'Grafik ms', 'Rechnen ms', 'Bildabstand gegen normal', 'Grafik gegen normal', 'Rechnen gegen normal', 'Schärfe', 'Pixel/Punkt', 'hochgeladen kB/Bild', 'Strecke m', 'Hänger', 'Abschnitte'].join('\t'), ...rows,
    '± = rund 95 % für alle Vergleiche zusammen. „−“ heißt: Ohne diesen Teil ist das Bild schneller. Ein langer Hänger zählt im Bildabstand höchstens vier Takte oder das Dreifache des üblichen.',
    ...(reasons.size ? [`Hänger beim normalen Laufen: ${[...reasons].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${n}× ${k}`).join(' · ')}`] : []),
    `Der Reihe nach, Bildabstand/Grafik ms: ${tallies.map((t) => `${t.leg.part} ${t.frames >= FRAMES ? `${t.value('bild').toFixed(1)}/${Number.isFinite(t.value('grafik')) ? t.value('grafik').toFixed(1) : '-'}` : '-'}`).join(' · ')}`].join('\n');
}
const fingerDown = (t: Tally) => t.touches / (t.leg.to - t.leg.counts) > TOUCHING;

/** Der laufende Abschnitt und wohin Gemessenes gehört. Die Uhr kommt von außen, in Sekunden */
export class Course {
  readonly legs: Leg[]; readonly tallies: Tally[] = []; private at = -1; private skip = true;
  constructor(readonly touch: boolean, private start: number, private enter: (leg: Leg) => void) { this.legs = legs(touch); }
  get seconds() { return this.legs.at(-1)!.to; }
  get leg(): Leg | null { return this.legs[this.at] ?? null; }
  /** Dieser Abschnitt, sobald seine Bilder zählen */ private tally: Tally | null = null;
  /** Vor jedem Bild: eventuell zum nächsten Abschnitt. false = alles durch */
  step(now: number): boolean {
    const t = now - this.start; while (this.at + 1 < this.legs.length && t >= this.legs[this.at + 1]!.from) { this.at++; this.tally = null; if (t < this.legs[this.at]!.to) this.enter(this.legs[this.at]!); }
    const { leg } = this; if (leg && !this.tally && t >= leg.counts && t < leg.to) { this.tallies.push((this.tally = new Tally(leg))); this.skip = true; } return t < this.seconds;
  }
  /** Der erste Abstand eines Abschnitts begann noch davor */
  frame(s: Step) { if (!this.tally) return; if (this.skip) this.skip = false; else if (s.ms < 1500) this.tally.add(s); }
  gpu(ms: number) { this.tally?.gpu.push(ms); } wake(gap: number) { if (gap < 1500) this.tally?.raw.add(gap); } touched() { if (this.tally) this.tally.touches++; } walked(m: number) { if (this.tally) this.tally.metres += m; }
  /** nächster Abschnitt, für die Ansage zum Finger */ get next(): Leg | null { return this.legs[this.at + 1] ?? null; }
}
