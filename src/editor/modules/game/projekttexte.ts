import { isPrivateText, templateOf } from '../../../pack/shape/texts';
import type { Line } from './texts';

/** Alles, was der Benutzer selbst geschrieben hat, steht in einem Bereich zuoberst: Darum geht es beim Übersetzen zuerst. */
export const OWN_AREA = 'Dein Projekt';
/** Felder mit Wortlaut, den Spieler lesen. Alles andere sind Kennungen, Werte oder Namen, die nur der Editor zeigt. */
const STORY = ['name', 'subtitle', 'desc', 'rumor', 'text', 'why', 'what', 'goal', 'then', 'won', 'how', 'found', 'beats', 'prompt', 'say', 'done', 'line', 'call', 'label', 'hello', 'bye', 'title', 'effect', 'names', 'seals', 'sealBroken', 'bossOpen', 'toBoss', 'bossDown', 'leave', 'arrive'];
const FIGHT = ['name', 'title', 'epitaph', 'intro', 'death', 'line', 'desc', 'text', 'item', 'lore', 'kind', 'label', 'adj', 'suffix'];
/** je Abschnitt: Felder mit Wortlaut und Zweige ohne */
const BOOK: Record<string, { title: string; keys: readonly string[]; skip?: readonly string[] }> = {
  regions: { title: 'Gebiet', keys: STORY, skip: ['foes', 'map', 'props', 'rolled'] }, quests: { title: 'Auftrag', keys: STORY, skip: ['needs', 'if', 'what'] }, dialogue: { title: 'Geschichte', keys: [...STORY, 'role'], skip: ['needs', 'if', 'price'] }, campaign: { title: 'Kapitel', keys: ['name', 'text', 'names'] },
  creatures: { title: 'Gegner', keys: FIGHT.filter((k) => k !== 'kind' && k !== 'item'), skip: ['mind', 'moves', 'loot'] }, abilities: { title: 'Fähigkeit', keys: ['name', 'desc'] }, gear: { title: 'Gegenstand', keys: FIGHT, skip: ['stats', 'look', 'effects', 'weapons'] }, classes: { title: 'Helden', keys: ['name', 'title', 'desc', 'lore', 'text'], skip: ['mind', 'stats', 'rules'] },
  cutscenes: { title: 'Film', keys: ['text', 'who', 'sub'] }, menus: { title: 'Oberfläche', keys: ['text', 'phoneText'], skip: ['images'] }, controls: { title: 'Steuerung', keys: ['name'], skip: ['keys', 'camera'] }, scripts: { title: 'Blaupause', keys: [] },
};
/** Bausteine, die etwas zeigen, in Blaupausen wie in Fähigkeiten; `name` ist dort ein Merker oder eine Variable */
const SHOWN = ['text', 'title', 'sub', 'prompt', 'label', 'a', 'b', 'c', 'd'], SHOWING = new Set(['bark', 'g_lose', 'g_win', 'goal', 'hint', 'hud_bar', 'hud_clock', 'hud_text', 'k_say', 'say', 'talk', 'thing', 'put_thing', 'title', 'use_as']);
type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);

/** Sammelt die Wortlaute der Abschnitte eines Projekts, in der Form des Katalogs: Zahlen sind Platzhalter, jeder Absatz ist eine Zeile. */
export function projectLines(raw: (id: string) => unknown): Line[] {
  const out = new Map<string, Line>(), put = (v: unknown, where: string) => { if (typeof v !== 'string') return; for (const p of v.split('\n')) { const t = templateOf(p); if (t && /\p{L}{2}/u.test(t.replace(/\{\d+\}/g, '')) && !/^(x_|asset:)/.test(t) && !isPrivateText(t) && !out.has(t)) out.set(t, { t, g: OWN_AREA, f: where }); } };
  for (const [id, { title, keys, skip = [] }] of Object.entries(BOOK)) {
    const walk = (v: unknown, where: string, depth: number): void => {
      if (depth > 12) return; if (Array.isArray(v)) { for (const x of v) walk(x, where, depth + 1); return; } if (!isRec(v)) return; /* Wirkungen und Bedingungen: Nur die Meldung ist Wortlaut, `what` ist dort eine Kennung */ if (typeof v.k === 'string') { put(v.text, where); return; } const named = typeof v.name === 'string' && depth < 4 && v.name ? `${title} „${v.name}“` : where;
      if (typeof v.type === 'string' && isRec(v.values)) { if (SHOWING.has(v.type)) for (const k of SHOWN) put(v.values[k], where); return; }
      for (const [k, x] of Object.entries(v)) { if (keys.includes(k) && typeof x === 'string') put(x, named); else if (keys.includes(k) && Array.isArray(x) && x.some((y) => typeof y === 'string')) for (const y of x) put(y, named); else if (!skip.includes(k) && typeof x === 'object') walk(x, named, depth + 1); }
    };
    walk(raw(id), title, 0);
  }
  return [...out.values()];
}
