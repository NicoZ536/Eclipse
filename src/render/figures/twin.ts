import type { FigureModel } from './model';
/** Spiegelbild des Hauptmanns Hanno: sein Netz, aber ohne Schatten und in der Phase seines Vorbilds */
export const twinImage = (m: FigureModel): FigureModel => ({ ...m, key: 'twin_image', shadeless: true, sense: (a, w) => w.state.actors.find((o) => o.id === a.ownerId)?.boss?.phase ?? 1 });
