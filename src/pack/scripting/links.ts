/**
 * Verweise der Skripte in andere Projektabschnitte: eigene Animationen (`clips`), eigene Filme (`cutscenes`) und Objekte des Szenen-Editors (`scene`).
 * Dazu Namen von Klängen und Musikstücken, die der Spielserver nicht kennt. Ein Abschnitt kennt nur sich selbst, darum prüft das hier der, der das ganze Projekt hat: der Editor am Baustein, der Prüfbericht und das Einspielen.
 */
import type { NodeFinding } from '../sim/scripts';
import { type Script, type ScriptsData, usedNodes } from '../shape/scripts';
import type { Finding } from '../section';
import { MANIFEST } from '../../audio/manifest';
import * as registry from '../../sim/registry';
import { LISTS, NODES, OWN_CLIP } from './nodes';

/** So beginnen eigene Filme (OWN in ../shape/cutscenes) */ const OWN_FILM = 'x_';
type Sections = Readonly<Record<string, unknown>>;
const entries = (s: Sections, id: string, key: string): Record<string, unknown> => ((s[id] as Record<string, Record<string, unknown>> | undefined)?.[key] ?? {});
const madeIds = (s: Sections): Set<string> => new Set(Object.values(entries(s, 'scene', 'scenes')).flatMap((e) => Object.keys((e as { made?: object } | null)?.made ?? {})));

export function checkForeign(script: Script, sections: Sections): NodeFinding[] {
  const clips = entries(sections, 'clips', 'clips'), films = entries(sections, 'cutscenes', 'films'), out: NodeFinding[] = []; let made: Set<string> | null = null;
  for (const n of usedNodes(script)) for (const p of NODES.get(n.type)?.in ?? []) {
    const v = n.values?.[p.id] ?? p.value; if (typeof v !== 'string' || n.wired.has(p.id)) continue; const at = { level: 'error' as const, node: n.id, ...(n.graph ? { graph: n.graph } : {}) }, say = (what: string) => out.push({ ...at, text: `${NODES.get(n.type)!.title}, ${p.label || 'Auswahl'}: ${what} gibt es im Projekt nicht mehr.` });
    const known = p.list === 'sounds' ? MANIFEST.sfx : p.list === 'music' ? MANIFEST.music : null; if (known && v && !Object.hasOwn(known, v)) out.push({ ...at, text: `${NODES.get(n.type)!.title}, ${p.label}: „${v}“ gibt es nicht.` });
    if (n.type === 'anim' && p.id === 'clip' && v.startsWith(OWN_CLIP) && !Object.hasOwn(clips, v.slice(OWN_CLIP.length))) say('Die eigene Animation');
    if (p.list === 'films' && v.startsWith(OWN_FILM) && !Object.hasOwn(films, v)) say('Den eigenen Film');
    if (v.startsWith('scene:made:') && !(made ??= madeIds(sections)).has(v.slice(11))) say('Das Objekt aus dem Szenen-Editor');
    const l = p.list ? LISTS.get(p.list) : undefined; if (l?.foreign && v && !l.items({ registry, script, data: (sections.scripts as ScriptsData | undefined) ?? { scripts: [script] }, sections }).some((x) => x.id === v)) say(`„${v}“`);
  }
  return out;
}
/** Alle Blaupausen eines Projekts und die Funktionen der Sammlung */
export const checkProject = (sections: Sections): Finding[] => [...((sections.scripts as ScriptsData | undefined)?.scripts ?? []), ...((sections.scripts as ScriptsData | undefined)?.library ?? []).map((f) => ({ ...f, name: `Sammlung: ${f.name}` }) as unknown as Script)].flatMap((s) => checkForeign(s, sections).map((f) => ({ level: f.level, text: `„${s.name}“: ${f.text}` })));
