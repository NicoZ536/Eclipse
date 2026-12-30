import type { Applier, Finding, SimHost } from '../section';
import { compile } from '../scripting/story';
import { DEEDS, type Deed, type StoryData, gaps, shape } from '../shape/story';
import { SIM_LISTS } from '../scripting/nodes';
import { hook, lend } from './scripts';

/** Gespräche und Aufträge laufen als Skripte, eines je Gebiet (../scripting/story). */
const applier: Applier<StoryData, SimHost> = {
  shape,
  mount({ registry: r }) { return { set(data, world) { const some = shape.count(data) > 0; lend(some ? ['hub', ...r.Regions.ids()].flatMap((g) => compile(data, g) ?? []) : [], world); }, /* auch eingespielt ohne eigene Skripte */ world: hook }; },
  verify(data, { registry: r }) {
    const out: Finding[] = gaps(data).map((g) => ({ level: g.level, text: `„${(data.talks[g.of] ?? data.quests[g.of])!.name}“: ${g.text}` }));
    const deeds = (name: string, l: readonly Deed[]) => { for (const d of l) for (const p of DEEDS[d.kind].params) { const v = String(d.p[p.key] ?? ''); if (!v) continue; const ids: readonly string[] | null = p.list === 'enemies' ? r.Enemies.ids() : p.list === 'resources' || p.list === 'rarities' ? SIM_LISTS[p.list] : null; if (ids && !ids.includes(v)) out.push({ level: 'error', text: `„${name}“, ${DEEDS[d.kind].title}: „${v}“ gibt es nicht.` }); } };
    const region = (name: string, g: string) => { if (g && g !== 'hub' && !r.Regions.find(g)) out.push({ level: 'error', text: `„${name}“: Das Gebiet „${g}“ gibt es nicht.` }); };
    for (const t of Object.values(data.talks)) { region(t.name, t.region); for (const l of t.lines) for (const a of l.answers) deeds(t.name, a.deeds); }
    for (const q of Object.values(data.quests)) { region(q.name, q.region); deeds(q.name, q.reward); for (const s of q.steps) for (const w of s.ways) { deeds(q.name, w.deeds); if (w.kind === 'kill' && w.what && !r.Enemies.find(w.what)) out.push({ level: 'error', text: `„${q.name}“: Den Gegner „${w.what}“ gibt es nicht.` }); } }
    return out;
  },
};
export default applier;
