import type { Kit } from '../../game/kit';
import type { UiPartApi } from './game';

/** Wortlaut des Spiels zu einem ersetzten Text; ohne Ersatz der Text selbst */
export const originalsOf = (k: Kit): ((n: Text) => string) => { const p = k.part<UiPartApi>('ui-editor'); return (n) => p.original(n); };
