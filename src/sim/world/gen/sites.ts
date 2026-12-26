/**
 * Schauplätze der Aufträge: Ausschnitte aus den Grundrissen mit eigenem Start und Ziel, dazu die alte Straße.
 * `map` nennt den Grundriss; die Kapitel achten darauf, dass er sich nicht mehrmals hintereinander wiederholt (meta/chapters).
 */
import type { RegionId } from '../../../contracts/ids';
import { LAYOUTS, type Layout, type Slot } from './layouts';
import type { PlaceId } from './prolog_sites';
import { SECTIONS } from './sections';

export interface Site {
  id: string; region: Exclude<RegionId, 'hub'>; map: string; /** Ortsangabe auf der Auftragskarte */ place: string;
  /** Räume der Ziele in der Reihenfolge des Wegs, mindestens drei; beim Boss leer */ marks: string[];
  /** wohin am Ende geflohen wird (Siegel) */ end: string;
  /** Ausschnitt eines Grundrisses … */ layout?: Layout; /** der ganze Grundriss mit eigenen Zielen, für lange Aufträge (`QuestSpec.long`) */ long?: Pick<Site, 'marks' | 'end' | 'layout'>; /** … oder die alte Straße, betreten an diesem Ort */ road?: PlaceId;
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
/** Ganzer Grundriss: Zum Boss wie in einer freien Expedition, sonst liegen die Ziele in den beiden Siegelräumen und zuletzt dort, wo sonst der Boss wartet. */
function whole(base: Layout, boss: boolean): Pick<Site, 'marks' | 'end' | 'layout'> {
  if (boss) return { marks: [], end: 'S', layout: base };
  const near = (k: string) => base.links.split(' ').flatMap((l) => (l[1] === '?' ? [] : l[0] === k ? [l[2]!] : l[2] === k ? [l[0]!] : [])), far: Record<string, number> = { S: 0 }, line = ['S'];
  for (const k of line) for (const n of near(k)) if (far[n] === undefined) { far[n] = far[k]! + 1; line.push(n); }
  const marks = [...line.filter((k) => base.nodes[k]![0] === 'key'), 'X'];
  return { marks, end: near('X').sort((a, b) => far[a]! - far[b]!)[0]!, layout: cut(base, { keep: Object.keys(base.nodes).join(' '), start: 'S', marks: marks.join(' '), slots: { X: 'key' } }) };
}
const from = (region: Exclude<Site['region'], 'mistsea'>, map: string) => LAYOUTS[region].find((l) => l.name === map)!;
const site = (id: string, region: Exclude<Site['region'], 'mistsea'>, map: string, place: string, o: Cut): Site => ({ id, region, map, place, marks: o.marks?.split(' ') ?? [], end: o.end ?? o.start, layout: cut(from(region, map), o), long: whole(from(region, map), !o.marks) });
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
  // ---- Kapitel 4: Aschelande
  site('a_zoll', 'ashlands', 'Kraterrand', 'Hinter dem alten Zolltor', { keep: 'S A B C D E F G X M N', start: 'S', marks: 'C F X', end: 'S', slots: { D: 'camp', X: 'key' } }),
  site('a_rand', 'ashlands', 'Kraterrand', 'Am Nordrand des Kraters', { keep: 'H G F I J K L M N X', start: 'H', marks: 'I K X', end: 'G', slots: { F: 'camp', X: 'key' } }),
  site('a_ader', 'ashlands', 'Glutader', 'An der Glutader', { keep: 'S A B C D E F G K L H', start: 'S', marks: 'E K L', end: 'D', slots: { L: 'key' } }),
  site('a_erzweg', 'ashlands', 'Glutader', 'Am alten Erzweg', { keep: 'N K L X M O J I D H', start: 'N', marks: 'K X J', end: 'L', slots: { X: 'key' } }),
  site('a_haus', 'ashlands', 'Schmiedegassen', 'Bei Karhaz’ altem Haus', { keep: 'S A B C D E G I J K', start: 'S', marks: 'D J I', end: 'B' }),
  site('a_gassen', 'ashlands', 'Schmiedegassen', 'In den Schmiedegassen', { keep: 'M L N O X K J I H F G', start: 'M', marks: 'N X H', end: 'L', slots: { X: 'key' } }),
  // Der Weg zu Karhaz
  site('a_karhaz_1', 'ashlands', 'Kraterrand', 'Der Krater', { keep: 'S A B C D E F G H X', start: 'S' }),
  site('a_karhaz_2', 'ashlands', 'Glutader', 'Der Krater', { keep: 'S C D I J O M X L H', start: 'S' }),
  site('a_karhaz_3', 'ashlands', 'Schmiedegassen', 'Der Krater', { keep: 'F H I G J K L M N O X', start: 'F' }),
  // ---- Kapitel 5: Zitadelle
  site('z_vorhof', 'citadel', 'Doppelhelix', 'Im Vorhof der Zitadelle', { keep: 'S A B C D E F G H M', start: 'S', marks: 'D M F', end: 'S' }),
  site('z_hallen', 'citadel', 'Doppelhelix', 'In den oberen Hallen', { keep: 'N I D H M J F O X G', start: 'N', marks: 'D F X', end: 'I', slots: { X: 'key' } }),
  site('z_sued', 'citadel', 'Das Auge', 'An der Südmauer', { keep: 'S B F E M H K L I A', start: 'S', marks: 'E H L', end: 'A' }),
  site('z_nord', 'citadel', 'Das Auge', 'An der Nordmauer', { keep: 'J G N D C A I L X K', start: 'J', marks: 'G A X', end: 'L', slots: { X: 'key' } }),
  site('z_turm', 'citadel', 'Nordturm', 'Am Nordturm', { keep: 'F E G O N H D K L M', start: 'F', marks: 'G K L', end: 'D' }),
  site('z_ketten', 'citadel', 'Nordturm', 'In den Kettenhallen', { keep: 'S A B C D E H I J K L', start: 'S', marks: 'E K L', end: 'C' }),
  // Der Weg zum Herzen
  site('z_herz_1', 'citadel', 'Doppelhelix', 'Das Herz der Zitadelle', { keep: 'S A C D E H I M N X', start: 'S' }),
  site('z_herz_2', 'citadel', 'Das Auge', 'Das Herz der Zitadelle', { keep: 'S A C D N G J I L X', start: 'S' }),
  site('z_herz_3', 'citadel', 'Nordturm', 'Das Herz der Zitadelle', { keep: 'S C I J K L M D H N X', start: 'S' }),
  // ---- Nach dem Ende: Frostkrone
  site('f_pass', 'frostcrown', 'Kehren', 'An den unteren Kehren', { keep: 'S A B C D E F G H I', start: 'S', marks: 'C D H', end: 'A' }),
  site('f_burg', 'frostcrown', 'Kehren', 'Oben an der Burgmauer', { keep: 'O F G H J M N P X I', start: 'O', marks: 'H J X', slots: { X: 'key' } }),
  site('f_zwinger', 'frostcrown', 'Zwinger', 'Unten am Torzwinger', { keep: 'S A C D E F G K L M', start: 'S', marks: 'D F G', end: 'A' }),
  site('f_hof', 'frostcrown', 'Zwinger', 'Im alten Burghof', { keep: 'G N M L D H I J O R X', start: 'G', marks: 'D J X', end: 'N', slots: { X: 'key' } }),
  site('f_tal', 'frostcrown', 'Talseite', 'Auf der Talseite', { keep: 'S A C D F G H I J K', start: 'S', marks: 'F H J', end: 'A' }),
  site('f_ober', 'frostcrown', 'Talseite', 'Unter dem Gletscher', { keep: 'J O N M K L P X F', start: 'J', marks: 'M L X', end: 'O', slots: { X: 'key' } }),
  // ---- Land im Morgen
  site('m_felder', 'morningland', 'Bachtal', 'Auf den Feldern am Mühlbach', { keep: 'S A B C D E F K G H', start: 'S', marks: 'D F H', end: 'A' }),
  site('m_haus', 'morningland', 'Bachtal', 'Vor dem Sommerhaus', { keep: 'K I L M G H N O X B', start: 'K', marks: 'L H X', end: 'I', slots: { X: 'key' } }),
  site('m_obst', 'morningland', 'Obsthang', 'Unten am Obsthang', { keep: 'S A B C D E G H I J M', start: 'S', marks: 'D H J', end: 'A' }),
  site('m_garten', 'morningland', 'Obsthang', 'In den Gärten am Hang', { keep: 'G F R H M J O N P X', start: 'G', marks: 'R J X', end: 'F', slots: { X: 'key' } }),
  site('m_dorf', 'morningland', 'Talgrund', 'In den Dörfern im Talgrund', { keep: 'S A B C D F G H I J', start: 'S', marks: 'C F J', end: 'A' }),
  site('m_park', 'morningland', 'Talgrund', 'Im alten Park', { keep: 'I J K L M N O P X H', start: 'I', marks: 'K M X', end: 'J', slots: { X: 'key' } }),
  // Der Weg zu Albrecht
  site('m_albrecht_1', 'morningland', 'Bachtal', 'Der Wintergarten', { keep: 'S B K I L M N X', start: 'S' }),
  site('m_albrecht_2', 'morningland', 'Obsthang', 'Der Wintergarten', { keep: 'S A H M R F G X', start: 'S' }),
  site('m_albrecht_3', 'morningland', 'Talgrund', 'Der Wintergarten', { keep: 'S A C F H I L N X', start: 'S' }),
  // Der Weg zu Edda
  site('f_edda_1', 'frostcrown', 'Kehren', 'Der Schlittenhof', { keep: 'S A C H I J M N X', start: 'S' }),
  site('f_edda_2', 'frostcrown', 'Zwinger', 'Der Schlittenhof', { keep: 'S A C K F M G N X', start: 'S' }),
  site('f_edda_3', 'frostcrown', 'Talseite', 'Der Schlittenhof', { keep: 'S A H I J O N X', start: 'S' }),
  // Ein eigener Abschnitt je Auftrag
  ...SECTIONS,
];
const byId = new Map(SITES.map((s) => [s.id, s]));
export const siteOf = (id: string): Site | undefined => byId.get(id);
/** Meldet einen Abschnitt nach, etwa einen Probe-Abschnitt der Prüfungen */
export const addSite = (s: Site) => { byId.set(s.id, s); };
/** Eigener Abschnitt eines Auftrags (./sections)? Sonst ist es einer der älteren Ausschnitte. */
export const isSection = (s: Pick<Site, 'id' | 'map'>): boolean => s.map === s.id;
/** Auftragsarten, die am letzten Ziel enden, wenn der alte Ausschnitt sein Ende am Anfang der Karte hat: Niemand läuft zurück. */
const FORWARD = new Set<string>(['salvage', 'escort', 'free']);
/** Raum, an dem der Auftrag endet */
export const endKey = (kind: string, s: Site): string => (!isSection(s) && FORWARD.has(kind) ? s.marks.at(-1) ?? s.end : s.end);
