import type { TalkDef, TalkLine } from '../../story/types';
/** Gespräche und Alltagszeilen eines Kapitels je Bewohner. Ohne Kapitel fehlen ihre Flags, dann bleiben sie stumm. */
export type ChapterTalks = Partial<Record<'veyra' | 'brannoc' | 'ysolde' | 'maera' | 'corvin' | 'talla', { talks: TalkDef[]; idle: TalkLine[] }>>;
