import type { BeatId, QuestText } from '../../data/chapters/types';
import type { Shape } from '../section';
import { type Cond, type Effect, bad, conds, dict, effects, int, list, maybeName, maybeText, name, num, obj, one, own, place, text, tidy } from './kit/story';

/**
 * Abschnitt `quests`: eigene Aufträge und Änderungen an denen des Spiels.
 * Ein eigener Auftrag ist entweder eine Kette von Schritten (`steps`) oder die Kopie eines vorhandenen (`copy`): Diese läuft mit dessen Ablauf, Karte und Szenen, nur mit eigenen Angaben.
 */
export const STEP_KINDS = ['goto', 'defeat', 'collect', 'use', 'talk', 'protect', 'decide', 'wait', 'script'] as const;
export type StepKind = (typeof STEP_KINDS)[number];
export interface StepOption { label: string; desc: string; /** Schritt danach; '' = der nächste in der Liste, 'end' = Auftrag erfüllt */ next: string; do: Effect[] }
export interface QuestStep {
  id: string; kind: StepKind; /** Zeile oben im Bild: „Findet den alten Turm“ */ text: string;
  /** Wo (siehe `place` in kit/story) */ place: string; /** so nah gilt als da, m */ r: number; /** wie viele */ n: number;
  /** Gegner; leer beim Besiegen = jeder zählt */ foe: string; /** Eigenschaften, mit Komma getrennt */ elite: string; /** Name über dem ersten Gegner oder dem Schützling */ name: string; /** Gegner stellt der Schritt selbst auf; sonst zählen die der Karte */ bring: boolean;
  /** Ding zum Sammeln oder Benutzen */ look: string; prompt: string; /** Haltezeit, s */ hold: number;
  /** wer dort steht (Bewohner) */ npc: string; /** Gespräch beim Ansprechen; leer = sein nächstes */ talk: string;
  /** Beschützen, Warten: Dauer in s */ seconds: number; /** Zeitlimit in s, 0 = keines */ limit: number; /** was bei Ablauf oder Sturz geschieht: '' = verloren, 'again' = der Schritt beginnt neu, sonst ein Schritt */ fail: string;
  /** Meldung zu Beginn und am Ende */ say: string; done: string; /** Wegweiser und Marke zeigen dorthin */ mark: boolean; /** eigenes Ereignis für Blaupausen */ signal: string;
  /** nur, wenn das alles zutrifft; sonst wird er übersprungen */ if: Cond[]; do: Effect[]; options: StepOption[]; next: string;
}
export const REPEATS = ['once', 'always'] as const;
export interface QuestCopy { from: string; patch: QuestPatch }
export interface OwnQuest {
  name: string; /** Grund in einem Satz */ why: string; /** wer darum bittet */ by: string; /** Gebiet, in dem er spielt */ region: string; /** Gegnerlevel, 0 = Level des Gebiets */ level: number;
  /** Am Portal frei wählbar; sonst nur als Teil eines Kapitels */ free: boolean; /** gehört zu den Jagden */ hunt: boolean; repeat: (typeof REPEATS)[number]; /** erst zu haben, wenn das gilt */ needs: Cond[];
  /** Meldung am Ende */ won: string; /** Lohn am Ende, für jeden */ reward: Effect[]; steps: QuestStep[]; copy?: QuestCopy;
}
/** Änderbare Angaben eines Auftrags mit dem Ablauf des Spiels */
export type QuestPatch = Partial<Pick<QuestText, 'name' | 'why' | 'by' | 'what' | 'goal' | 'then' | 'won' | 'how' | 'found' | 'foe' | 'beats'>> & { /** Angaben je Ziel: Anzahl, Gegner, Zeile */ acts?: { count?: number; foe?: string; name?: string; line?: string; call?: string; done?: string }[] };
export interface QuestsData { own: Record<string, OwnQuest>; changed: Record<string, QuestPatch> }

export const QUEST_LIMITS = { quests: 120, steps: 40, options: 6 } as const;
export const BEATS: readonly BeatId[] = ['guard', 'sleepers', 'runner', 'winch', 'clues', 'levers', 'falling', 'nest', 'ally', 'duel', 'lure', 'bridge', 'swarm', 'spores', 'flood', 'whirl', 'ore_cart', 'quench', 'thaw', 'relay', 'shade', 'fog', 'tilt', 'hush', 'rush', 'daybreak', 'lull'];
export const blankStep = (id: string, kind: StepKind): QuestStep => ({ id, kind, text: '', place: 'mid', r: 5, n: kind === 'defeat' ? 5 : kind === 'collect' ? 3 : 1, foe: '', elite: '', name: '', bring: kind === 'defeat', look: kind === 'collect' ? 'mushroom_glow' : 'altar', prompt: '', hold: kind === 'use' ? 1.2 : 0.6, npc: '', talk: '', seconds: 40, limit: 0, fail: '', say: '', done: '', mark: true, signal: '', if: [], do: [], options: [], next: '' });
function step(v: unknown, at: string): QuestStep {
  const o = obj(v, at), kind = one(o.kind, STEP_KINDS, `${at}: Schrittart`), b = blankStep(name(o.id, `${at}: Ein Schritt`), kind), go = (x: unknown) => maybeName(x, `${at}: Ein Schritt`);
  return { ...b, text: maybeText(o.text, `${at}: Die Zeile`, 120), place: o.place === undefined ? b.place : place(o.place, at), r: num(o.r, `${at}: Der Umkreis`, 1.5, 40, b.r), n: int(o.n, `${at}: Die Anzahl`, 1, kind === 'defeat' ? 60 : 12, b.n), foe: maybeName(o.foe, `${at}: Der Gegner`), elite: maybeName(o.elite, `${at}: Die Elite`), name: maybeText(o.name, `${at}: Der Name`, 40), bring: o.bring === undefined ? b.bring : o.bring === true, look: maybeName(o.look, `${at}: Das Ding`) || b.look, prompt: maybeText(o.prompt, `${at}: Der Knopf`, 60), hold: num(o.hold, `${at}: Die Haltezeit`, 0, 10, b.hold), npc: maybeName(o.npc, `${at}: Die Person`), talk: maybeName(o.talk, `${at}: Das Gespräch`), seconds: num(o.seconds, `${at}: Die Dauer`, 1, 600, b.seconds), limit: num(o.limit, `${at}: Das Zeitlimit`, 0, 1800, 0), fail: go(o.fail), say: maybeText(o.say, `${at}: Die Meldung`, 200), done: maybeText(o.done, `${at}: Die Meldung`, 200), mark: o.mark !== false, signal: maybeText(o.signal, `${at}: Das Ereignis`, 60), if: conds(o.if, at), do: effects(o.do, at), next: go(o.next),
    options: list(o.options, `${at}, Antworten`, QUEST_LIMITS.options, (x): StepOption => { const q = obj(x, at); return { label: text(q.label, `${at}: Eine Antwort`, 80), desc: maybeText(q.desc, `${at}: Eine Antwort`, 160), next: go(q.next), do: effects(q.do, at) }; }) };
}
export function checkPatch(v: unknown, at: string): QuestPatch {
  const o = obj(v, at), t = (k: string, max: number) => maybeText(o[k], `${at}: „${k}“`, max) || undefined;
  return tidy({ name: t('name', 80), why: t('why', 300), by: maybeName(o.by, at) || undefined, what: t('what', 60), goal: t('goal', 120), then: t('then', 120), won: t('won', 200), how: t('how', 300), found: o.found === undefined ? undefined : list(o.found, at, 8, (x) => maybeText(x, at, 200)), foe: maybeName(o.foe, at) || undefined, beats: o.beats === undefined ? undefined : list(o.beats, at, 6, (x) => one(x, BEATS, `${at}: Ablauf`)),
    acts: o.acts === undefined ? undefined : list(o.acts, at, 6, (x) => { const a = obj(x ?? {}, at); return tidy({ count: a.count === undefined ? undefined : int(a.count, at, 1, 12), foe: maybeName(a.foe, at) || undefined, name: maybeText(a.name, at, 40) || undefined, line: maybeText(a.line, at, 120) || undefined, call: maybeText(a.call, at, 200) || undefined, done: maybeText(a.done, at, 200) || undefined }); }) });
}
export function checkQuest(o: Record<string, unknown>, id: string): OwnQuest {
  const title = text(o.name, `Auftrag „${id}“: Der Name`, 80), at = `Auftrag „${title}“`, steps = list(o.steps, `${at}, Schritte`, QUEST_LIMITS.steps, (s, i) => step(s, `${at}, Schritt ${i + 1}`)), ids = new Set(steps.map((s) => s.id)); if (ids.size !== steps.length) bad(`${at}: Zwei Schritte haben dieselbe Kennung.`);
  const c = o.copy === undefined ? undefined : obj(o.copy, at); if (c && steps.length) bad(`${at}: Eine Kopie hat keine eigenen Schritte.`);
  return { name: title, why: maybeText(o.why, `${at}: Der Grund`, 300), by: maybeName(o.by, `${at}: Der Auftraggeber`), region: name(o.region, `${at}: Das Gebiet`), level: int(o.level, `${at}: Das Level`, 0, 60, 0), free: o.free !== false, hunt: o.hunt === true, repeat: one(o.repeat, REPEATS, `${at}: Wiederholung`, 'once'), needs: conds(o.needs, at), won: maybeText(o.won, `${at}: Die Schlussmeldung`, 200), reward: effects(o.reward, `${at}, Lohn`), steps, ...(c ? { copy: { from: name(c.from, `${at}: Das Vorbild`), patch: checkPatch(c.patch ?? {}, at) } } : {}) };
}
export const shape: Shape<QuestsData> = {
  id: 'quests', title: 'Aufträge', empty: () => ({ own: {}, changed: {} }),
  check(raw) { const r = obj(raw, 'Der Abschnitt'); return { own: dict(r.own, 'Eigene Aufträge', QUEST_LIMITS.quests, own, checkQuest), changed: dict(r.changed, 'Geänderte Aufträge', 400, name, (o, id) => checkPatch(o, `Auftrag „${id}“`)) }; },
  count: (d) => Object.keys(d.own).length + Object.values(d.changed).reduce((n, p) => n + Object.keys(p).length, 0),
};
/** Schritt nach `s`: der genannte, sonst der nächste der Liste; null = fertig */
export function after(q: Pick<OwnQuest, 'steps'>, s: QuestStep, next = s.next): QuestStep | null { if (next === 'end') return null; if (next) return q.steps.find((x) => x.id === next) ?? null; return q.steps[q.steps.indexOf(s) + 1] ?? null; }
/** Mängel eines Auftrags, die beim Spielen auffielen: Sackgassen, unerreichte Schritte, fehlende Angaben */
export function questFaults(q: OwnQuest): { step?: string; level: 'error' | 'warn'; text: string }[] {
  const out: ReturnType<typeof questFaults> = [], ids = new Set(q.steps.map((s) => s.id)), say = (level: 'error' | 'warn', text: string, step?: string) => out.push({ level, text, ...(step ? { step } : {}) }); if (q.copy) return out; if (!q.steps.length) { say('error', 'Der Auftrag hat noch keinen Schritt.'); return out; }
  const seen = new Set<string>(), open = [q.steps[0]!]; let ends = false; while (open.length) { const s = open.pop()!; if (seen.has(s.id)) continue; seen.add(s.id); const ways = s.kind === 'decide' && s.options.length ? s.options.map((o) => after(q, s, o.next)) : [after(q, s)]; if (s.if.length) ways.push(after(q, s, '')); if (s.fail && s.fail !== 'again') ways.push(after(q, s, s.fail)); for (const o of s.do.concat(s.options.flatMap((x) => x.do))) if (o.k === 'step' && o.step) ways.push(after(q, s, o.step)); for (const w of ways) if (w) open.push(w); else ends = true; }
  if (!ends) say('error', 'Kein Weg führt zum Ende: Die Schritte drehen sich im Kreis.');
  for (const s of q.steps) { const at = `„${s.text || s.id}“`; for (const n of [s.next, s.fail, ...s.options.map((o) => o.next)]) if (n && n !== 'end' && n !== 'again' && !ids.has(n)) say('error', `${at} führt zu einem Schritt, den es nicht gibt.`, s.id); if (!seen.has(s.id)) say('warn', `${at} wird nie erreicht.`, s.id); if (!s.text && s.kind !== 'decide') say('warn', `Schritt ${q.steps.indexOf(s) + 1}: Oben im Bild stünde nichts. Schreibe, was zu tun ist.`, s.id); if (s.kind === 'defeat' && s.bring && !s.foe) say('error', `${at}: Wähle, welcher Gegner erscheint.`, s.id); if (s.kind === 'talk' && !s.npc) say('error', `${at}: Wähle, mit wem man spricht.`, s.id); if (s.kind === 'decide' && s.options.length < 2) say('error', `${at}: Eine Entscheidung braucht mindestens zwei Antworten.`, s.id); if (s.kind === 'script' && !s.signal) say('error', `${at}: Nenne das Ereignis, auf das die Blaupause hört.`, s.id); }
  return out;
}
