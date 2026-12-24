/**
 * Gespräche zu den Kapiteln: Wer bittet um den nächsten Schritt, und was hat sich durch den letzten geändert? Eine Datei je Gebiet, je Bewohner eine Liste.
 * Die Merker `due_`, `open_` und `done_` leitet meta/chapters ab. Ohne Kapitel gibt es sie nicht, dann erscheint auch keines dieser Gespräche.
 */
import type { NpcDef, TalkDef, TalkLine } from '../types';
import { ashlands, ashlandsIdle } from './ashlands';
import { citadel, citadelIdle } from './citadel';
import { FROST_READY, MORNING_READY } from '../../stages';
import { frostcrown, frostcrownIdle } from './frostcrown';
import { morningland, morninglandIdle } from './morningland';
import { passage } from './passage';
import { sanctum, sanctumIdle } from './sanctum';
import { valtheris, valtherisIdle } from './valtheris';

export type ChapterTalks = Record<string, TalkDef[]>;
const ALL: ChapterTalks[] = [passage, valtheris, sanctum, ashlands, citadel, ...(FROST_READY ? [frostcrown] : []), ...(MORNING_READY ? [morningland] : [])];
/** Alltagszeilen eines Kapitels, je Bewohner */
const IDLE: Record<string, TalkLine[]>[] = [valtherisIdle, sanctumIdle, ashlandsIdle, citadelIdle, ...(FROST_READY ? [frostcrownIdle] : []), ...(MORNING_READY ? [morninglandIdle] : [])];
/** Hängt die Kapitelgespräche an: Was der Bewohner sonst zu sagen hat, kommt zuerst. */
export const withChapters = (n: NpcDef): NpcDef => ({ ...n, talks: [...n.talks, ...ALL.flatMap((c) => c[n.id] ?? [])], idle: [...n.idle, ...IDLE.flatMap((c) => c[n.id] ?? [])] });
