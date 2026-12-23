/** Alle Gesprächspartner mit Namen, Gesprächen und Alltagszeilen. */
import type { NpcDef } from '../story/types';
import { brannoc } from './brannoc';
import { corvin } from './corvin';
import { maera } from './maera';
import { talla } from './talla';
import { veyra } from './veyra';
import { lostSoul, merchant } from './wayside';
import { ysolde } from './ysolde';
import { ashlandsTalks } from './chapters/ashlands';
import type { ChapterTalks } from './chapters/types';
/** Gespräche der Kapitel, hinter den allgemeinen */
const CHAPTER_TALKS: ChapterTalks[] = [ashlandsTalks];
const withChapters = (n: NpcDef): NpcDef => { const more = CHAPTER_TALKS.flatMap((c) => c[n.id as keyof ChapterTalks] ?? []); return { ...n, talks: [...n.talks, ...more.flatMap((m) => m.talks)], idle: [...n.idle, ...more.flatMap((m) => m.idle)] }; };
/** Bewohner der Heimatbasis */
export const HUB_NPCS: NpcDef[] = [veyra, brannoc, ysolde, maera, corvin, talla].map(withChapters);
export const NPCS: NpcDef[] = [...HUB_NPCS, merchant, lostSoul];
const byId = new Map(NPCS.map((n) => [n.id, n]));
export const npcById = (id: string): NpcDef | undefined => byId.get(id);
