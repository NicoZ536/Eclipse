import type { Ui } from '../../core/ctx';

/**
 * Gehört ein zweiter Mensch zum Duo? Die Rolle allein sagt das nicht: Wer einmal Gastgeber war, bleibt es, auch wenn der Partner längst fort ist.
 * Während einer Unterbrechung zählt er weiter, seine Zeile in der Lobby bleibt dann stehen.
 */
export const inCoop = (ui: Pick<Ui, 'app'>): boolean => { const { session: s, lobby: l } = ui.app; return s?.role === 'client' || l.role === 'client' && ['connected', 'reconnecting'].includes(l.status) || l.players.some((p) => !p.local) || !!s?.state.actors.some((a) => a.kind === 'player' && a.id !== s.localId); };
