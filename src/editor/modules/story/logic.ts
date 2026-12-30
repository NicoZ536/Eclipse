import { type Kit, type Line, type Quest, type StoryData, type Talk, ENDS } from '../../../pack/shape/story';

/** Reine Umbauten an Gesprächen und Aufträgen, ohne Oberfläche */
export const freshId = (prefix: string, l: readonly { id: string }[]): string => `${prefix}${l.reduce((m, x) => Math.max(m, Number(new RegExp(`^${prefix}(\\d+)$`).exec(x.id)?.[1] ?? 0)), 0) + 1}`;
export const short = (t: string, n = 34): string => { const s = t.replace(/\s+/g, ' ').trim(); return !s ? 'leere Zeile' : s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s; };

export interface Branch { line: Line; /** je Antwort: die Zeile darunter, sofern sie nicht schon weiter oben steht */ next: (Branch | null)[] }
/** Gespräch als Baum. Jede Zeile steht genau einmal da; weitere Wege zu ihr sind Verweise. `loose`: Anfänge mit Bedingung und Zeilen ohne Weg dorthin */
export function tree(t: Pick<Talk, 'lines' | 'first'>): { root: Branch | null; loose: Branch[] } {
  const by = new Map(t.lines.map((l) => [l.id, l])), seen = new Set<string>();
  const grow = (l: Line): Branch => { seen.add(l.id); return { line: l, next: l.answers.map((a) => { const n = a.to ? by.get(a.to) : undefined; return n && !seen.has(n.id) ? grow(n) : null; }) }; };
  const root = t.lines[0] ? grow(t.lines[0]) : null, loose: Branch[] = []; for (const f of t.first) { const l = by.get(f.to); if (l && !seen.has(l.id)) loose.push(grow(l)); } for (const l of t.lines) if (!seen.has(l.id)) loose.push(grow(l)); return { root, loose };
}
/** Entfernt eine Zeile. Wer zu ihr führte, beendet jetzt das Gespräch. */
export function dropLine(t: Talk, id: string): void { t.lines = t.lines.filter((l) => l.id !== id); t.first = t.first.filter((f) => f.to !== id); for (const l of t.lines) for (const a of l.answers) if (a.to === id) a.to = ''; }
/** Entfernt einen Schritt. Wege dorthin gehen weiter, wohin er selbst geführt hätte. */
export function dropStep(q: Quest, id: string): void { const s = q.steps.find((x) => x.id === id), on = s?.ways.find((w) => w.to !== id)?.to ?? 'done'; q.steps = q.steps.filter((x) => x.id !== id); for (const x of q.steps) for (const w of x.ways) if (w.to === id) w.to = on; }
/** Neuer Schritt am Ende: Was bisher den Auftrag erfüllte, führt jetzt zu ihm */
export function addStep(q: Quest): string { const id = freshId('s', q.steps), last = q.steps.at(-1); q.steps.push({ id, text: '', ways: [{ kind: 'kill', what: '', n: 3, to: 'done', deeds: [] }] }); for (const w of last?.ways ?? []) if (w.to === 'done') w.to = id; return id; }
/** Nimmt einen Auftrag oder ein Gespräch samt allen Verweisen heraus */
export function dropAll(d: StoryData, id: string): void {
  const quest = id in d.quests, gone = (l: { kind: string; p: Record<string, unknown> }[]) => l.filter((x) => !(quest && x.kind === 'quest' && x.p.id === id)), free = (c?: { of: string; id: string }) => !(quest && c?.of === 'quest' && c.id === id); delete d.quests[id]; delete d.talks[id];
  for (const t of Object.values(d.talks)) { t.first = t.first.filter((f) => free(f.when)); for (const l of t.lines) for (const a of l.answers) { a.deeds = gone(a.deeds) as typeof a.deeds; if (!free(a.when)) delete a.when; } }
  for (const q of Object.values(d.quests)) { q.reward = gone(q.reward) as typeof q.reward; for (const s of q.steps) { for (const w of s.ways) w.deeds = gone(w.deeds) as typeof w.deeds; if (!quest) for (const w of s.ways) if (w.kind === 'talk' && w.what === id) w.what = ''; } }
}
/** Setzt eine Vorlage ein: Platzhalter werden zu neuen Kennungen */
export function plant(d: StoryData, kit: Kit, ids: { talk: string; quest: string; flags: string[] }): void {
  const s = JSON.parse(JSON.stringify(kit), (_k, v: unknown) => (v === '$q' ? ids.quest : v === '$t' ? ids.talk : typeof v === 'string' && /^\$f\d$/.test(v) ? ids.flags[Number(v[2])] : v)) as Kit;
  if (s.quest) d.quests[ids.quest] = { ...s.quest, region: '' }; if (s.talk) d.talks[ids.talk] = { ...s.talk, region: '', at: '' }; s.flags?.forEach((f, i) => { d.flags[ids.flags[i]!] = f; });
}
export const isEnd = (to: string): boolean => (ENDS as readonly string[]).includes(to);
