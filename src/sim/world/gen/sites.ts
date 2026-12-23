/**
 * Schauplätze der Aufträge: Ausschnitte aus den Grundrissen mit eigenem Start und Ziel, dazu die alte Straße.
 * `map` nennt den Grundriss; die Kapitel achten darauf, dass er sich nicht mehrmals hintereinander wiederholt (meta/chapters).
 */
import type { RegionId } from '../../../contracts/ids';
import { LAYOUTS, type Layout, type Slot } from './layouts';
import type { PlaceId } from './prolog_sites';

export interface Site {
  id: string; region: Exclude<RegionId, 'hub'>; map: string; /** Ortsangabe auf der Auftragskarte */ place: string;
  /** Räume der Ziele in der Reihenfolge des Wegs, mindestens drei; beim Boss leer */ marks: string[];
  /** wohin am Ende geflohen wird (Siegel) */ end: string;
  /** Ausschnitt eines Grundrisses … */ layout?: Layout; /** … oder die alte Straße, betreten an diesem Ort */ road?: PlaceId;
}
interface Cut { keep: string; start: string; end?: string; marks?: string; /** andere Rolle als im Grundriss */ slots?: Record<string, Slot> }
const RADIUS: Partial<Record<Slot, number>> = { start: 10, fight: 12, key: 13, camp: 8.5, side: 8.5 };
/** Rand um den Ausschnitt in Metern */
const EDGE = 26;

/** Schneidet Räume aus einem Grundriss: ohne `X` als Bossraum wird der letzte Zielraum das Ende der Karte. */
function cut(base: Layout, o: Cut): Layout {
  const keep = o.keep.split(' '), nodes: Layout['nodes'] = {}, marks = o.marks?.split(' ') ?? [];
  for (const k of keep) { const [slot, x, z, r] = base.nodes[k]!, want: Slot = k === o.start ? 'start' : o.slots?.[k] ?? slot; nodes[k] = [want, x, z, want === slot ? r : RADIUS[want] ?? r]; }
  const all = Object.values(nodes), x0 = Math.min(...all.map((n) => n[1] - n[3])) - EDGE, z0 = Math.min(...all.map((n) => n[2] - n[3])) - EDGE, w = Math.max(...all.map((n) => n[1] + n[3])) + EDGE - x0, h = Math.max(...all.map((n) => n[2] + n[3])) + EDGE - z0;
  for (const n of all) { n[1] -= x0; n[2] -= z0; }
  // Wer an einem Nebenweg beginnt, geht trotzdem auf einem breiten Weg los
  const links = base.links.split(' ').filter((l) => keep.includes(l[0]!) && keep.includes(l[2]!)).map((l) => (l[1] === '~' && (l[0] === o.start || l[2] === o.start) ? `${l[0]}-${l[2]}` : l)).join(' ');
  return { name: base.name, w: Math.ceil(w), h: Math.ceil(h), nodes, links, start: o.start, end: marks[marks.length - 1] ?? 'X' };
}
const from = (region: Site['region'], map: string) => LAYOUTS[region].find((l) => l.name === map)!;
const site = (id: string, region: Site['region'], map: string, place: string, o: Cut): Site => ({ id, region, map, place, marks: o.marks?.split(' ') ?? [], end: o.end ?? o.start, layout: cut(from(region, map), o) });
const road = (id: string, start: PlaceId, end: PlaceId, marks: PlaceId[]): Site => ({ id, region: 'woods', map: 'Alte Straße', place: 'Die alte Straße', marks, end, road: start });

export const SITES: Site[] = [
  site('w_hoefe', 'woods', 'Mäander', 'Bei den verlassenen Höfen', { keep: 'S A B C D E F G K L Q', start: 'S', marks: 'E F K', end: 'A' }),
  site('w_bach', 'woods', 'Mäander', 'Am Totenbach', { keep: 'I H D C E F L M N O X', start: 'I', marks: 'E L X', end: 'H', slots: { N: 'camp', X: 'key' } }),
  site('w_see', 'woods', 'Schwarzer See', 'Am Westufer des Schwarzen Sees', { keep: 'S A B C D G I K L X', start: 'S', marks: 'D G X', end: 'A', slots: { X: 'key' } }),
  site('w_moor', 'woods', 'Schwarzer See', 'Im Moor am Schwarzen See', { keep: 'O N H E J F B S A X', start: 'O', marks: 'X E A', end: 'B', slots: { J: 'camp', X: 'key', S: 'fight' } }),
  site('w_hang', 'woods', 'Rabenhang', 'Unten am Rabenhang', { keep: 'S A B C D E F G M X L', start: 'S', marks: 'D F X', end: 'C', slots: { X: 'key' } }),
  site('w_grat', 'woods', 'Rabenhang', 'Oben am Rabenhang', { keep: 'H G I J K L M X A C Q', start: 'H', marks: 'J X C', end: 'K', slots: { X: 'key' } }),
  road('w_strasse', 'road', 'inn', ['hollow', 'yard', 'block']), road('w_heimweg', 'block', 'road', ['windfall', 'yard', 'hollow']),
  // Der Weg zum Hirsch
  site('w_hirsch_1', 'woods', 'Mäander', 'Die Geweihlichtung', { keep: 'S A C D E H I M N X', start: 'S', slots: { N: 'camp' } }),
  site('w_hirsch_2', 'woods', 'Schwarzer See', 'Die Geweihlichtung', { keep: 'S A B F E J H O N X', start: 'S', slots: { J: 'camp' } }),
  site('w_hirsch_3', 'woods', 'Rabenhang', 'Die Geweihlichtung', { keep: 'H G I J K L M X A Q', start: 'H' }),

  site('v_tor', 'valtheris', 'Königsstraße', 'In der Unterstadt', { keep: 'S A B C D E F G H I M', start: 'S', marks: 'C I G', end: 'A' }),
  site('v_gassen', 'valtheris', 'Königsstraße', 'Im Handwerkerviertel', { keep: 'K G M F H I D C B L J', start: 'K', marks: 'F D J', end: 'G' }),
  site('v_koenig', 'valtheris', 'Königsstraße', 'An der Königsstraße', { keep: 'M F G H A B C D I J X', start: 'M', marks: 'A D X', end: 'F', slots: { X: 'key' } }),
  site('v_terrasse', 'valtheris', 'Terrassen', 'Auf den unteren Terrassen', { keep: 'S A B C D E F G H I J', start: 'S', marks: 'D I F', end: 'A' }),
  site('v_garten', 'valtheris', 'Terrassen', 'In den Terrassengärten', { keep: 'E C A B D F G H I J L', start: 'E', marks: 'A F J', end: 'C' }),
  site('v_oben', 'valtheris', 'Terrassen', 'Auf den oberen Terrassen', { keep: 'N L F J H I D K M X', start: 'N', marks: 'F D X', slots: { X: 'key' } }),
  site('v_mauer', 'valtheris', 'Stadtmauer', 'Auf der Stadtmauer', { keep: 'S A B C D E F G H L M N', start: 'S', marks: 'C H M', end: 'A' }),
  site('v_turm', 'valtheris', 'Stadtmauer', 'Am alten Mauerturm', { keep: 'O K I E J L F M X N', start: 'O', marks: 'J F X', end: 'K', slots: { X: 'key' } }),
  site('v_west', 'valtheris', 'Stadtmauer', 'An der Westmauer', { keep: 'H G F D C B A E I J K', start: 'H', marks: 'C A K', end: 'D' }),
  // Der Weg zum Wächter
  site('v_waechter_1', 'valtheris', 'Königsstraße', 'Das Königstor', { keep: 'S A H C F D G E I J X', start: 'S' }),
  site('v_waechter_2', 'valtheris', 'Terrassen', 'Das Königstor', { keep: 'S A B H I J C D K M X', start: 'S' }),
  site('v_waechter_3', 'valtheris', 'Stadtmauer', 'Das Königstor', { keep: 'S A E I F J K L M O X', start: 'S' }),

  site('s_zisterne', 'sanctum', 'Zisterne', 'Rund um die Zisterne', { keep: 'S A B C D E F G H J L', start: 'S', marks: 'B D G', end: 'A' }),
  site('s_kanal', 'sanctum', 'Zisterne', 'Am Westkanal', { keep: 'I D E B A F G H C J', start: 'I', marks: 'D A G', end: 'J' }),
  site('s_tief', 'sanctum', 'Zisterne', 'In den tiefen Becken', { keep: 'K G L C X D J I B', start: 'K', marks: 'G X D', end: 'L', slots: { X: 'key' } }),
  site('s_fall', 'sanctum', 'Kaskade', 'Oben an den Kaskaden', { keep: 'S A B C D E F G H I', start: 'S', marks: 'C F H', end: 'A' }),
  site('s_becken', 'sanctum', 'Kaskade', 'An den mittleren Kaskaden', { keep: 'G F K J D N I H A B', start: 'G', marks: 'D N H', end: 'K' }),
  site('s_grund', 'sanctum', 'Kaskade', 'Am Grund der Kaskaden', { keep: 'M L H X N I J D K', start: 'M', marks: 'H X J', end: 'L', slots: { X: 'key' } }),
  site('s_damm', 'sanctum', 'Alter Damm', 'Auf dem alten Damm', { keep: 'S A B C D E F M N L K', start: 'S', marks: 'C F N', end: 'A' }),
  site('s_ufer', 'sanctum', 'Alter Damm', 'Am Fuß des Damms', { keep: 'G F H I J K L N M E', start: 'G', marks: 'F J M', end: 'H' }),
  site('s_schleuse', 'sanctum', 'Alter Damm', 'Bei den alten Schleusen', { keep: 'B C D E F X N M A', start: 'B', marks: 'D X M', end: 'A', slots: { X: 'key' } }),
  // Der Weg zum Orakel
  site('s_orakel_1', 'sanctum', 'Zisterne', 'Das Orakelbecken', { keep: 'S A B F C D G J L X', start: 'S' }),
  site('s_orakel_2', 'sanctum', 'Kaskade', 'Das Orakelbecken', { keep: 'S A C H I L D F J N X', start: 'S' }),
  site('s_orakel_3', 'sanctum', 'Alter Damm', 'Das Orakelbecken', { keep: 'S A B C D E F M N L K X', start: 'S' }),
];
const byId = new Map(SITES.map((s) => [s.id, s]));
export const siteOf = (id: string): Site | undefined => byId.get(id);
