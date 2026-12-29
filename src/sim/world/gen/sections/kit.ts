/** Abschnitte: Jeder Auftrag spielt in seinem eigenen, von Hand gezeichneten Stück des Gebiets. Regeln und Maße: docs/MISSIONEN.md. */
import type { Layout } from '../layouts';
import type { Site } from '../sites';

export interface Section {
  /** Ortsangabe auf der Auftragskarte, im ganzen Spiel einmalig */ place: string;
  w: number; h: number; nodes: Layout['nodes']; links: string;
  /** Raum, in dem der Lauf beginnt */ start: string; /** Räume der Ziele in der Reihenfolge des Wegs */ marks: string;
  /** letzter Raum: Hier endet der Auftrag, hier geht das Portal auf. Er liegt vorn, nie am Anfang */ end: string;
  /** Wüste: Fuß des Leuchtturms. Ohne Angabe steht er hinter dem Bossraum */ tower?: [number, number];
  /** nicht spiegeln oder drehen: Umland und Wege dürfen feste Koordinaten nennen */ fixed?: boolean;
  /** Schmale, zerklüftete Räume rücken weniger als üblich, sonst erkennt man den Ort nicht wieder (Layout.sway) */ sway?: number;
}
/** `id` = Kennung des Auftrags mit vorangestelltem `q_`: ein Abschnitt, ein Auftrag. */
export const section = (region: Site['region'], id: string, o: Section): Site => ({
  id, region, map: id, place: o.place, marks: o.marks.split(' ').filter(Boolean), end: o.end,
  layout: { name: id, w: o.w, h: o.h, nodes: o.nodes, links: o.links, start: o.start, end: o.end, ...(o.fixed ? { fixed: true, east: true } : {}), ...(o.sway === undefined ? {} : { sway: o.sway }), ...(o.tower ? { tower: o.tower } : {}) },
});
