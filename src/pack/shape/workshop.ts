import type { Shape } from '../section';
import { type ObjectDoc, checkObject } from './objects';

/** Abschnitt `workshop`: angefangene Arbeiten der Objektwerkstatt, noch nicht im Spiel. Nur für den Editor; ins Inhaltspaket kommt davon nichts. */
export interface WorkshopData { /** Schlüssel: `prop:barrel/1`, `item:w_…` oder `own:<kennung>` */ drafts: Record<string, ObjectDoc> }
/** So viele Entwürfe bleiben liegen */ export const DRAFTS = 24;
const KEY = /^(prop:[a-z0-9_]{1,60}\/\d{1,4}|item:[a-z0-9_]{1,60}(#(side|shoulder|back))?|own:[a-z0-9][a-z0-9_]{2,39})$/;
export const shape: Shape<WorkshopData> = {
  id: 'workshop', title: 'Werkstatt', own: true, empty: () => ({ drafts: {} }),
  check(raw) { if (typeof raw !== 'object' || raw === null) throw new Error('Die Entwürfe der Werkstatt sind unlesbar.'); const out: WorkshopData = { drafts: {} }, l = Object.entries((raw as Partial<WorkshopData>).drafts ?? {}); for (const [k, d] of l.slice(0, DRAFTS)) { if (!KEY.test(k)) throw new Error('Ein Entwurf der Werkstatt hat eine unzulässige Kennung.'); out.drafts[k] = checkObject(d, k); } return out; },
  /** Entwürfe zählen nicht als Änderung am Spiel */ count: () => 0,
};
