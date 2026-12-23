/**
 * Gespräche zu den Kapiteln: Wer bittet um den nächsten Schritt, und was hat sich durch den letzten geändert? Eine Datei je Gebiet, je Bewohner eine Liste.
 * Die Merker `due_`, `open_` und `done_` leitet meta/chapters ab. Ohne Kapitel gibt es sie nicht, dann erscheint auch keines dieser Gespräche.
 */
import type { NpcDef, TalkDef, TalkLine } from '../types';
import { ashlands, ashlandsIdle } from './ashlands';
import { citadel, citadelIdle } from './citadel';
import { sanctum } from './sanctum';
import { valtheris } from './valtheris';

export type ChapterTalks = Record<string, TalkDef[]>;
const ALL: ChapterTalks[] = [valtheris, sanctum, ashlands, citadel];
/** Alltagszeilen eines Kapitels, je Bewohner */
const IDLE: Record<string, TalkLine[]>[] = [ashlandsIdle, citadelIdle];
/** Hängt die Kapitelgespräche an: Was der Bewohner sonst zu sagen hat, kommt zuerst. */
export const withChapters = (n: NpcDef): NpcDef => ({ ...n, talks: [...n.talks, ...ALL.flatMap((c) => c[n.id] ?? [])], idle: [...n.idle, ...IDLE.flatMap((c) => c[n.id] ?? [])] });
