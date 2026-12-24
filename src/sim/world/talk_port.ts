/**
 * Anschluss für Ereignisse, die ein Gespräch mit einem Bewohner öffnen. Sie werden schon beim Kartenbau gebraucht, die Gespräche selbst erst im Spiel:
 * Liefe es direkt über ./talk, lüde der Kartenhelfer (app/charts.worker) jeden Text aller Bewohner mit. ./talk trägt sich beim Laden hier ein.
 */
import type { Interactable } from '../../contracts/sim';
import type { World } from '../World';

export interface TalkPort { openTalk(w: World, playerId: number, npcId: string, i?: Interactable): void; hasNews(w: World, playerId: number, npcId: string): boolean }
let port: TalkPort | null = null;
export const useTalk = (p: TalkPort) => { port = p; };
export const openTalk: TalkPort['openTalk'] = (w, playerId, npcId, i) => port?.openTalk(w, playerId, npcId, i);
export const hasNews: TalkPort['hasNews'] = (w, playerId, npcId) => !!port?.hasNews(w, playerId, npcId);
