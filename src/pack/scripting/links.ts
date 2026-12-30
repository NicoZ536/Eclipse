/**
 * Verweise der Skripte in andere Projektabschnitte: eigene Animationen (`clips`), eigene Filme (`cutscenes`) und Objekte des Szenen-Editors (`scene`).
 * Dazu Namen von Klängen und Musikstücken, die der Spielserver nicht kennt. Ein Abschnitt kennt nur sich selbst, darum prüft das hier der, der das ganze Projekt hat: der Editor am Baustein, der Prüfbericht und das Einspielen.
 */
import type { NodeFinding } from '../sim/scripts';
import type { Script, ScriptsData } from '../shape/scripts';
import type { Finding } from '../section';
import type { StoryData } from '../shape/story';
import { compile } from './story';
import { MANIFEST } from '../../audio/manifest';
import { NODES, OWN_CLIP } from './nodes';

/** So beginnen eigene Filme (OWN in ../shape/cutscenes) */ const OWN_FILM = 'x_';
type Sections = Readonly<Record<string, unknown>>;
const entries = (s: Sections, id: string, key: string): Record<string, unknown> => ((s[id] as Record<string, Record<string, unknown>> | undefined)?.[key] ?? {});
const madeIds = (s: Sections): Set<string> => new Set(Object.values(entries(s, 'scene', 'scenes')).flatMap((e) => Object.keys((e as { made?: object } | null)?.made ?? {})));

export function checkForeign(script: Script, sections: Sections): NodeFinding[] {
  const clips = entries(sections, 'clips', 'clips'), films = entries(sections, 'cutscenes', 'films'), out: NodeFinding[] = []; let made: Set<string> | null = null;
  for (const n of script.nodes) for (const p of NODES.get(n.type)?.in ?? []) {
    const v = n.values?.[p.id] ?? p.value; if (typeof v !== 'string' || script.wires.some((w) => w.b === n.id && w.bp === p.id)) continue; const say = (what: string) => out.push({ level: 'error', node: n.id, text: `${NODES.get(n.type)!.title}, ${p.label || 'Auswahl'}: ${what} gibt es im Projekt nicht mehr.` });
    const known = p.list === 'sounds' ? MANIFEST.sfx : p.list === 'music' ? MANIFEST.music : null; if (known && v && !Object.hasOwn(known, v)) out.push({ level: 'error', node: n.id, text: `${NODES.get(n.type)!.title}, ${p.label}: „${v}“ gibt es nicht.` });
    if (n.type === 'anim' && p.id === 'clip' && v.startsWith(OWN_CLIP) && !Object.hasOwn(clips, v.slice(OWN_CLIP.length))) say('Die eigene Animation');
    if (p.list === 'films' && v.startsWith(OWN_FILM) && !Object.hasOwn(films, v)) say('Den eigenen Film');
    if (v.startsWith('scene:made:') && !(made ??= madeIds(sections)).has(v.slice(11))) say('Das Objekt aus dem Szenen-Editor');
  }
  return out;
}
/** Alle Skripte eines Projekts, auch die aus Gesprächen und Aufträgen */
export const checkProject = (sections: Sections): Finding[] => [...((sections.scripts as ScriptsData | undefined)?.scripts ?? []).flatMap((s) => checkForeign(s, sections).map((f) => ({ level: f.level, text: `„${s.name}“: ${f.text}` }))), ...checkStory(sections)];
export function checkStory(sections: Sections): Finding[] {
  const d = sections.story as StoryData | undefined; if (!d) return []; const out = new Map<string, Finding>(), one = (name: string, part: StoryData) => { for (const g of new Set(['', ...Object.values({ ...part.talks, ...part.quests }).map((x) => x.region)])) { const s = compile({ ...part, flags: d.flags }, g); if (s) for (const f of checkForeign(s, sections)) { /* ohne den Namen des Bausteins: Den sieht hier niemand */ const text = `„${name}“: ${f.text.replace(/^[^:]*: /, '')}`; out.set(text, { level: f.level, text }); }; } };
  for (const [k, t] of Object.entries(d.talks)) one(t.name, { talks: { [k]: t }, quests: {}, flags: {} }); for (const [k, q] of Object.entries(d.quests)) one(q.name, { talks: {}, quests: { [k]: q }, flags: {} }); return [...out.values()];
}
