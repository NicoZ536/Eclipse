/** Angaben je Modell (`angaben/<name>.json`). Alles außer `kind` und `id` ist freiwillig; Bedeutung und Beispiele: docs/NEUGESTALTUNG.md, „Ein Modell einbauen“. */
import { STUFFS, type Flame, type Keep, type Live, type Motion, type Panel, type Stuff } from '../../src/render/imported/format';
import { MOVE } from '../../src/render/core/move';
import type { Fringe } from './laubsaum';
import type { FigureLook } from '../../src/contracts/sim';
import type { Sleeve } from './huelse';
import { checkModular, type Modular } from './gelenke';
import type { Tone } from '../../src/data/items/looks/solids';

export type Vec3 = [number, number, number];
export type Axis = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
export const SURFACES = ['plain', 'stone', 'wood', 'leaf', 'metal', 'cloth'] as const;
export type Surface = (typeof SURFACES)[number];
export const TONES: readonly Tone[] = ['steel', 'dark', 'trim', 'grip', 'wood', 'bone', 'cloth', 'stone', 'glow', 'edge'];

/** Ein Bereich: alles in dieser Farbe und/oder in diesem Kasten (Metern im fertigen Modell) */
export interface Area {
  color?: string; /** Farbabstand (Oklab), Standard 0,09. Ein Kasten ohne Farbe gilt damit nur, wo keine Farbe näher liegt */ within?: number; box?: [Vec3, Vec3];
  /** neue Farbe; ohne Angabe bleibt die der Textur */ paint?: string; /** Zahl der Farbstufen in diesem Bereich, Standard 2 */ tones?: number;
  metal?: number; glow?: number; tint?: number; noise?: number; stipple?: boolean; /** Linienwinkel, 0 = längs */ angle?: number;
  /** Stoff eines Gegenstands: Seine Farbe nimmt das Spiel aus der Farbtafel des Stücks, das die Form trägt */ tone?: Tone;
  /** Stoff einer Requisite: Seine Farbe nimmt das Spiel aus dem Gebiet, in dem sie steht; `glow` und `warm` leuchten von selbst */ stuff?: Stuff; /** Windbewegung einer Requisite (Laub, Gras 0,035, Tuch 0,06) */ sway?: number;
  surf?: Surface; /** kräftige Farbe behalten (Banner, Glas) */ vivid?: boolean;
  /** dünnes Kennzeichen am Kopf (Brille, Reif): Die Spielansicht behält seine Form der Nahansicht */ keep?: boolean;
  /** nur an diese Knochen binden; `cape*` meint alle, die so beginnen */ bones?: string[];
}
export interface SkeletonSettings {
  /** false = Skelett der GLB übergehen und alles selbst binden */ use?: boolean;
  /** Knochen der GLB → Spielknochen, '' = gehört zum Elternknochen */ bones?: Record<string, string>;
  /** Spielknochen, die der Umwandler selbst bindet; `frontL*` meint alle, die so beginnen */ own?: string[];
  /** Knochen der GLB → Drehung um die Hochachse in Grad, samt allem, was an ihnen hängt: stellt einen zur Seite gewendeten Kopf gerade, bevor gemessen und gebunden wird. Positiv dreht nach +x */ turn?: Record<string, number>;
  /** Höhe (m), unter der `turn` nichts mitnimmt und ab der es ganz gilt: Ein Bein ohne eigene Kette hängt sonst am Hals */ turnAbove?: [none: number, full: number];
  /** false = Maße des Spiels behalten und das Modell darauf strecken */ fit?: boolean;
  /** true = der Kopf kommt aus dem Bauplan (`Sculpt.keep`): Was an ihm hängt, etwa Mimik und Haar, behält Abstand und Größe */ ownHead?: boolean;
}
/** Körperteile, die sich nachformen lassen */
export const SHAPES = ['head', 'shoulders', 'hands'] as const;
export type ShapePart = (typeof SHAPES)[number];
export interface Shape { /** Größe um das Gelenk: überall gleich oder je Achse (x = Breite, y = Höhe, z = Tiefe) */ scale?: number | Vec3; /** Neigung in Grad, größer als 0 = blickt nach oben */ tilt?: number }
/** Mund, den die Textur nur andeutet (m) */
export interface Mouth { /** Höhe der Mundmitte als Anteil der Körpergröße, etwa 0,87 */ y: number; /** Mitte zur Seite, Standard: unter der Nasenspitze */ x?: number; /** Standard 0,05 */ width?: number; /** Standard 0,009 */ height?: number; /** So weit liegen die Winkel höher, Standard 0,006 */ smile?: number; paint: string }
/** Teil eines Tiers, dessen Skelett aus dem Generator nicht passt (Flügel, Panzer, Zange) */
export interface Part { /** Knochen des Spiels, vom Ansatz zur Spitze; leer = das Teil fällt weg */ bones: string[]; /** Kästen im ausgerichteten Modell (m) */ boxes: [Vec3, Vec3][]; /** nur Flächen dieser Bereiche aus `areas`, gezählt ab 1 */ areas?: number[]; /** Ansatz im Modell, er kommt auf den ersten Knochen (m) */ at: Vec3; /** Größe um den Ansatz */ scale?: number | Vec3; /** Drehung um den Ansatz in Grad, vor der Größe */ turn?: Vec3 }
/** Ein Teil einer Requisite umsetzen, etwa einen schwebenden Balken auflegen */
export interface Shift { /** Kasten (m) nach dem Ausrichten; es gilt die Mitte jedes Dreiecks */ box: [Vec3, Vec3]; /** Verschiebung (m) */ by?: Vec3; /** Drehung um die Mitte des Kastens in Grad, vorher */ turn?: Vec3 }
export interface Settings {
  kind: 'figure' | 'item' | 'prop';
  /** Kennung im Spiel: Figur, Gegenstand oder Requisite (`art` oder `art/variante`) */ id: string;
  /** GLB, relativ zur Angabedatei */ source?: string;
  /** Die GLB ist ein Satz nebeneinanderstehender Stücke: `[2, 4]` nimmt das zweite von vier, von vorn gesehen von links */ piece?: [nth: number, of: number];
  /** Der Satz hat mehrere Reihen übereinander: `[1, 2]` nimmt die untere von zweien */ level?: [nth: number, of: number]; /** wie `level`, aber vor `piece`: Die Reihen haben verschieden viele Stücke */ row?: [nth: number, of: number];
  /** Ausschnitt von vorn gesehen, als Anteile `[links, rechts, unten, oben]` von dem, was `piece` und `level` übrig lassen: trennt verwachsene Nachbarn (mit `piece` [1, 1]) und schneidet Überstehendes ab, bevor die Größe gemessen wird */ window?: [left: number, right: number, bottom: number, top: number];
  /** Nur zusammenhängende Teile, deren Mitte in diesem Kasten der GLB liegt (Anteile 0 bis 1 je Achse der GLB), vor `piece` und `level`: für Sätze in zwei Reihen hintereinander */ crop?: [Vec3, Vec3];
  /** Aussehen der bisherigen Figur, an der Skelett und Größe gemessen werden (Helden) */ look?: Partial<FigureLook>;
  /** Blickrichtung und Oberseite in der GLB */ facing?: Axis; up?: Axis;
  /** weitere Drehung in Grad, danach */ rotate?: Vec3;
  /** Höhe in Metern, Standard: wie das bisherige Modell */ height?: number; /** Verschiebung nach dem Ausrichten (m) */ offset?: Vec3;
  /** Stab: Der Schaft bis zu diesem Anteil der Höhe steht danach senkrecht und ist etwa `width` (m) dick, damit ihn die Faust umschließt. Der Kopf behält seine Form. */ shaft?: { to: number; width: number };
  /** Ring: macht den Reif, also alles bis zu diesem Anteil der Höhe, auf `width` seiner Breite schmal, damit das Loch zu sehen bleibt. Der Aufsatz behält seine Form. Gilt vor `rotate`, von vorn gesehen. */ band?: { to: number; width: number };
  /** Waffe: Auf diesem Anteil der Höhe (0 unten, 1 oben) liegt die Hand. Das Stück rückt dort mit der Griffmitte in den Ursprung. `true`: Die Höhe bleibt, nur die Mitte rückt. */ hold?: number | true;
  /** Mitte: `feet` = Füße unter dem Becken, `box` = Mitte wie beim bisherigen Modell, `none` = Ursprung der GLB */ center?: 'feet' | 'box' | 'none';
  /** Haltung in der GLB: Winkel der Arme gegen das Lot (T-Pose 90, A-Pose 45) und einzelne Gelenke (m) */ pose?: { arms?: number; joints?: Record<string, Vec3> };
  /** Skelett der GLB: übernehmen (Standard, wenn sie eines hat), von Hand nachbessern oder übergehen */ skeleton?: SkeletonSettings;
  /** Zahl der Farben, Standard 14 */ colors?: number; /** Farbflecken unter dieser Größe (cm²) gehen in der Nachbarfläche auf */ specks?: number;
  /** Farben wie im Baukasten aufhellen und entsättigen (Standard ja: Die Texturen des Generators sind für das Licht im Spiel zu dunkel) */ wash?: boolean;
  /** ganzes Modell punktiert statt schraffiert (Fell, Stein) */ stipple?: boolean; /** Oberfläche der Requisite, Standard stone */ surf?: Surface; noise?: number;
  areas?: Area[];
  /** Hautton in der Textur und, wenn er anders sein soll, im Spiel: Haut wird punktiert statt schraffiert */ skin?: { color: string; paint?: string };
  mouth?: Mouth;
  /** Körperteile eines Zweibeiners nachformen, damit er aus der steilen Kamera lesbar ist */ shape?: Partial<Record<ShapePart, Shape>>;
  /** nach `drop`: Lose Teile mit weniger als diesem Anteil am größten entfallen (0,05 = ein Zwanzigstel) */ least?: number;
  /** zieht um die eigene Mitte breiter, höher oder tiefer, etwa einen zu schmal geratenen runden Schild */ stretch?: Vec3;
  /** Beinschutz, Stiefel und Stulpen: bringt die Röhre auf das Nennmaß des Glieds; ersetzt `height`, `hold` und `offset` */ sleeve?: Sleeve;
  /** drückt alles oberhalb von `above` und unterhalb von `below` (m) in der Höhe zusammen, etwa eine zu hohe Schneelast oder die Enden eines zu langen Buchs */ squash?: { above?: number; below?: number; scale: number };
  /** vergrößert Teile in Kästen (m) um einen festen Punkt, etwa eine zu kleine Laterne um ihren Haken */ grow?: { box: [Vec3, Vec3]; scale: number | Vec3; at: Vec3 }[];
  /** Requisite, deren Schauseite nur vorn ist: Alles hinter dieser Tiefe (m) fällt weg, die Vorderseite steht gespiegelt dahinter, die Schnittebene liegt auf z = 0 */ twin?: number;
  /** Requisite mit Zeichen des Bauplans (`live: ["shine"]`): setzt vorn und hinten in dieses Feld (m) eine glatte Tafel in der Ebene `z − slope · y`, auf der sie liegen */ panel?: Panel;
  /** macht einen zu dick geratenen Oberkörper flacher: ab `above` (m, weich über 14 cm) schrumpft die Tiefe auf `depth`; was weiter als `wide` (m) von der Mitte liegt, also die Arme, bleibt */ slim?: { above: number; depth: number; wide: number };
  /** Teile, die einzeln an Knochen des Spiels kommen; dazu gehört `skeleton.use` = false */ parts?: Part[];
  /** Zweibeiner in starre Einzelteile zerlegen (zerlegen.mjs, letzter Schritt): `true` schneidet nur an den Schultern; sonst je Gelenk `soft`, `cut` oder Feinangaben, auch für eine Seite (`elbowL`) */ modular?: true | Modular;
  /** Knochen, an die nichts gebunden wird */ without?: string[];
  /** Kästen (m), deren Dreiecke wegfallen: abstehende Zweige und Splitter, die vereinfacht in der Luft hingen */ drop?: [Vec3, Vec3][];
  /** Teile umsetzen, nach `drop` und vor `squash` und `stretch` */ shift?: Shift[];
  /** Zieldreiecke nah, Spielansicht, fern */ triangles?: Vec3; /** Kante ab diesem Winkel (Grad) */ crease?: number;
  flames?: Flame[]; /** Requisite: Das behält sie vom Bauplan, etwa `["flame", "smoke", "spark"]`; alles Übrige kommt aus der Datei */ live?: Live[]; /** Requisite: Bewegung von Teilen der Datei (pendelnde Laterne, schwebender Splitter, wanderndes Licht) */ motions?: Motion[];
  /** Requisiten: Teile des Bauplans, die neben dem neuen Modell bleiben (Feuer, Rauch, Wirbel, Sinnbild). Größe und Grundfläche richten sich dann nur nach dem Rest. */ keep?: Keep[];
  /** Requisiten: hängende Blattspitzen auf den Flanken des Laubs (Bereiche mit `stuff` leafA/leafB), je ein Dreieck: `size` = Länge (m), `count` = höchstens so viele, `gap` = Abstand als Vielfaches der Länge */ fringe?: Fringe;
  /** Requisiten: `[1.5, 0.1]` hellt Seitenflächen auf und gibt einen Hauch Eigenlicht, wie es die Baupläne in Morgenland, Frost und Kellern tun */ light?: [number, number];
  /** Requisiten aus vereisten Orten (`ICED`): so dicht liegt dort Schnee auf allem, was nach oben zeigt */ snow?: number;
  /** Requisiten: setzt das Modell aus mehreren Teilen einer oder mehrerer Vorlagen zusammen, etwa ein Haus aus Esse und Schuppen. Ersetzt `piece`, `window` und die Anpassung an das bisherige Modell. */ build?: Block[];
}
/** Baustein: Ausschnitt einer Vorlage, auf `size` Meter gebracht und mit der Mitte seiner Unterseite nach `at` gestellt */
export interface Block {
  /** andere Vorlage im selben Ordner (ohne Endung); ohne Angabe die des Satzes */ from?: string;
  /** wie in `Settings` */ piece?: [number, number]; window?: [number, number, number, number]; least?: number;
  /** Breite, Höhe, Tiefe (m) nach der Drehung; 0 = im Verhältnis zur Höhe */ size: Vec3; at: Vec3;
  /** Grad um x, y, z, vor dem Messen */ rotate?: Vec3; /** Grad um x, y, z, nach dem Messen um den Fußpunkt: Schieflage */ lean?: Vec3;
  /** Kästen im fertigen Modell, in denen von diesem Teil nichts bleibt */ drop?: [Vec3, Vec3][];
}

const KEYS: Record<keyof Settings, true> = { kind: true, id: true, source: true, piece: true, level: true, row: true, crop: true, window: true, least: true, look: true, facing: true, up: true, rotate: true, height: true, offset: true, center: true, hold: true, shaft: true, band: true, pose: true, skeleton: true, colors: true, specks: true, wash: true, stipple: true, surf: true, noise: true, areas: true, without: true, triangles: true, crease: true, flames: true, fringe: true, build: true, light: true, keep: true, live: true, motions: true, grow: true, twin: true, panel: true, shape: true, skin: true, mouth: true, drop: true, squash: true, stretch: true, sleeve: true, slim: true, parts: true, shift: true, snow: true, modular: true };
const MOUTH_KEYS: Record<keyof Mouth, true> = { y: true, x: true, width: true, height: true, smile: true, paint: true };
const PART_KEYS: Record<keyof Part, true> = { bones: true, boxes: true, areas: true, at: true, scale: true, turn: true };
const AREA_KEYS: Record<keyof Area, true> = { color: true, within: true, box: true, paint: true, tones: true, metal: true, glow: true, tint: true, noise: true, stipple: true, angle: true, surf: true, vivid: true, keep: true, bones: true, tone: true, stuff: true, sway: true };
const SKELETON_KEYS: Record<keyof SkeletonSettings, true> = { use: true, bones: true, own: true, turn: true, turnAbove: true, fit: true, ownHead: true };
const AXES: readonly Axis[] = ['+x', '-x', '+y', '-y', '+z', '-z'];

/** Prüft die Angaben; ein Tippfehler soll auffallen, statt still nichts zu bewirken. */
export function checkSettings(s: Settings, where = 'Angaben'): Settings {
  const fail = (text: string): never => { throw new Error(`${where}: ${text}`); };
  if (!['figure', 'item', 'prop'].includes(s.kind)) fail('`kind` muss figure, item oder prop sein');
  if (!s.id) fail('`id` fehlt');
  for (const k of Object.keys(s)) if (!(k in KEYS)) fail(`unbekannte Angabe \`${k}\``);
  for (const k of Object.keys(s.skeleton ?? {})) if (!(k in SKELETON_KEYS)) fail(`skeleton: unbekannte Angabe \`${k}\``);
  for (const k of Object.keys(s.mouth ?? {})) if (!(k in MOUTH_KEYS)) fail(`mouth: unbekannte Angabe \`${k}\``);
  if (s.parts && s.skeleton?.use !== false) fail('`parts` braucht `skeleton.use` = false');
  for (const [i, part] of (s.parts ?? []).entries()) { for (const k of Object.keys(part)) if (!(k in PART_KEYS)) fail(`Teil ${i + 1}: unbekannte Angabe \`${k}\``); if (!part.bones || !part.boxes?.length || !part.at) fail(`Teil ${i + 1} braucht \`bones\`, \`boxes\` und \`at\``); }
  for (const [part, wish] of Object.entries(s.shape ?? {})) {
    if (!SHAPES.includes(part as ShapePart)) fail(`shape: unbekannter Körperteil \`${part}\``);
    for (const k of Object.keys(wish)) if (k !== 'scale' && k !== 'tilt') fail(`shape.${part}: unbekannte Angabe \`${k}\``);
  }
  if (s.modular && s.kind !== 'figure') fail('`modular` gilt nur für Figuren');
  if (s.modular) checkModular(s.modular, fail);
  if (s.keep && s.kind !== 'prop') fail('`keep` gilt nur für Requisiten');
  for (const [i, k] of (s.keep ?? []).entries()) if (Object.keys(k).some((q) => !['what', 'box', 'shift'].includes(q)) || (k.what && k.what !== 'glow' && k.what !== 'move' && !(k.what in MOVE))) fail(`keep ${i + 1}: nur \`what\` (glow, move oder eine Bewegungsart), \`box\` und \`shift\``);
  if (s.build && (s.kind !== 'prop' || !s.build.length)) fail('`build` gilt nur für Requisiten und braucht Teile');
  for (const [i, b] of (s.build ?? []).entries()) { for (const k of Object.keys(b)) if (!['from', 'piece', 'window', 'least', 'size', 'at', 'rotate', 'lean', 'drop'].includes(k)) fail(`build ${i + 1}: unbekannte Angabe \`${k}\``); if (b.size?.length !== 3 || !(b.size[1] > 0) || b.at?.length !== 3) fail(`build ${i + 1} braucht \`size\` und \`at\``); }
  for (const axis of [s.facing, s.up]) if (axis && !AXES.includes(axis)) fail(`Richtung \`${axis}\``);
  if (s.piece && (s.kind === 'figure' || !(s.piece[0] >= 1 && s.piece[0] <= s.piece[1]))) fail('`piece` braucht [Stück, Anzahl]; Figuren entstehen einzeln');
  if (s.window && (s.kind === 'figure' || s.window.length !== 4 || !(s.window[0] < s.window[1] && s.window[2] < s.window[3]))) fail('`window` braucht [links, rechts, unten, oben] als Anteile; Figuren entstehen einzeln');
  if (s.triangles && !(s.triangles[0] >= s.triangles[1] && s.triangles[1] >= s.triangles[2])) fail('`triangles` muss abnehmen');
  for (const [i, area] of (s.areas ?? []).entries()) {
    for (const k of Object.keys(area)) if (!(k in AREA_KEYS)) fail(`Bereich ${i + 1}: unbekannte Angabe \`${k}\``);
    if (!area.color && !area.box) fail(`Bereich ${i + 1} braucht \`color\` oder \`box\``);
    if (area.tone && (s.kind !== 'item' || !TONES.includes(area.tone))) fail(`Bereich ${i + 1}: Stoff \`${area.tone}\``);
    if (area.stuff && (s.kind !== 'prop' || !STUFFS.includes(area.stuff))) fail(`Bereich ${i + 1}: Stoff \`${area.stuff}\``);
    if (area.sway !== undefined && s.kind !== 'prop') fail(`Bereich ${i + 1}: \`sway\` gilt nur für Requisiten`);
    if (area.surf && !SURFACES.includes(area.surf)) fail(`Bereich ${i + 1}: Oberfläche \`${area.surf}\``);
  }
  return s;
}
