/** Feste Körper der Requisiten: Kreise und Kapseln am Boden, abgeleitet aus dem gezeichneten Modell (data/colliders). */
import { exact } from '../core/exact';
import type { Interactable, LevelMap, PropPlacement } from '../contracts/sim';
import { COLLIDERS } from '../data/colliders';

/** Andere Körper für eine Requisitenart, aus dem Inhaltspaket: kein Körper, ein Faktor auf den Halbmesser oder eigene Formen wie in data/colliders */
export interface PropRule { off?: boolean; grow?: number; forms?: number[][][] }

/** Strecke von (x, z) um (dx, dz) mit Halbmesser r; Länge 0 = Kreis */
export interface Body { x: number; z: number; dx: number; dz: number; /** 1 / Länge², 0 beim Kreis */ q: number; r: number; /** hält Geschosse auf */ cover: boolean; prop: PropPlacement }

/** `collide` ist der Platzbedarf beim Aufstellen (0 = durchlässig); wo man wirklich anstößt, sagt die Form des Modells. */
export function bodiesOf(p: PropPlacement): Body[] { return ruledBodies(p); }
/** dasselbe mit einer Regel des Inhaltspakets für diese Art */
export function ruledBodies(p: PropPlacement, rule?: PropRule): Body[] {
  if (p.collide <= 0 || p.soft || rule?.off) return []; const forms = rule?.forms ?? COLLIDERS[p.kind], grow = rule?.grow ?? 1, cover = p.collide >= 0.35;
  if (!forms) return [{ x: p.x, z: p.z, dx: 0, dz: 0, q: 0, r: p.collide * grow, cover, prop: p }];
  const s = exact.sin(p.rot) * p.scale, c = exact.cos(p.rot) * p.scale, n = forms.length;
  return forms[(((p.body ?? p.variant) % n) + n) % n]!.map((f) => {
    const dx = f.length > 3 ? (f[3]! - f[0]!) * c + (f[4]! - f[1]!) * s : 0, dz = f.length > 3 ? (f[4]! - f[1]!) * c - (f[3]! - f[0]!) * s : 0, l = dx * dx + dz * dz;
    return { x: p.x + f[0]! * c + f[1]! * s, z: p.z + f[1]! * c - f[0]! * s, dx, dz, q: l > 0 ? 1 / l : 0, r: f[2]! * p.scale * grow, cover, prop: p };
  });
}
/** Ab diesem Halbmesser ist ein Akteur so hoch (Koloss: gut 4 m), dass er sich unter niedrigen Bögen den Kopf stieße */
export const GIANT = 1.2;
/** Bogen mit genügend Platz zwischen den Pfeilern, aber zu niedrigem Scheitel: ab diesen Größen passt auch ein Riese hindurch */
const HEADROOM: Partial<Record<PropPlacement['kind'], number>> = { arch: 1.38, arch_broken: 1.2, sun_gate: 1.38 };
/** Sperre unter dem Scheitel, die nur Riesen aufhält */
function lintelOf(p: PropPlacement): Body | null {
  const min = HEADROOM[p.kind]; if (!min || p.collide <= 0 || p.soft || p.scale >= min) return null;
  const half = 1.3 * p.scale, dx = exact.cos(p.rot) * half * 2, dz = -exact.sin(p.rot) * half * 2; return { x: p.x - dx / 2, z: p.z - dz / 2, dx, dz, q: 1 / (dx * dx + dz * dz), r: 0.3 * p.scale, cover: false, prop: p };
}
/** Lage des nächsten Punkts auf der Achse, 0..1 */
export const bodyAt = (b: Body, x: number, z: number) => { const t = ((x - b.x) * b.dx + (z - b.z) * b.dz) * b.q; return t < 0 ? 0 : t > 1 ? 1 : t; };
/** Abstand eines Punkts zur Oberfläche, innen negativ */
export const bodyDist = (b: Body, x: number, z: number) => { const t = bodyAt(b, x, z), ex = x - b.x - b.dx * t, ez = z - b.z - b.dz * t; return Math.sqrt(ex * ex + ez * ez) - b.r; };

const BUCKET = 4, /** größter Akteur plus Reserve */ REACH = 1.5, NONE: Body[] = [];
/** `cells` ist ein lückenloses Raster ab (ox, oz); außerhalb liegt nichts */
interface Index { /** Körper, die vergehen können */ loose: Body[]; looseKey: string; /** weggenommene Auftragsziele, deren Körper gerade nicht gilt, mit ihrem Halbmesser */ away: Map<Body, number>; awayKey: string; all: Body[]; lintels: Body[]; cells: Body[][]; ox: number; oz: number; w: number; h: number }
const index = new WeakMap<LevelMap, Index>();
function indexOf(map: LevelMap): Index { return index.get(map) ?? build(map); }
/**
 * Baut die Körper einer fertigen Karte neu, nach Änderungen an ihren Requisiten oder mit Regeln je Art. Der Kartenbau selbst kennt keine Regeln: Er läuft auch in Helfern, die das Inhaltspaket nicht haben, und muss überall dieselbe Karte liefern.
 * Danach stimmt das Wegenetz nicht mehr, siehe `renewNav`.
 */
export function reshape(map: LevelMap, rules: Readonly<Record<string, PropRule>> | null | undefined = ruled.get(map)) { if (rules) ruled.set(map, rules); else ruled.delete(map); build(map); if (recent === map) recent = null; }
const ruled = new WeakMap<LevelMap, Readonly<Record<string, PropRule>>>();
/** Regeln einer Karte, um sie auf eine geänderte Fassung derselben Karte zu übertragen */ export const rulesOf = (map: LevelMap) => ruled.get(map);
function build(map: LevelMap): Index {
  const rules = ruled.get(map), all: Body[] = [], cells = new Map<number, Body[]>(); let ox = Infinity, oz = Infinity, ex = -Infinity, ez = -Infinity;
  for (const p of map.props) for (const b of ruledBodies(p, rules?.[p.kind])) {
    all.push(b); const m = b.r + REACH, x0 = Math.floor((Math.min(b.x, b.x + b.dx) - m) / BUCKET), x1 = Math.floor((Math.max(b.x, b.x + b.dx) + m) / BUCKET), z0 = Math.floor((Math.min(b.z, b.z + b.dz) - m) / BUCKET), z1 = Math.floor((Math.max(b.z, b.z + b.dz) + m) / BUCKET);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = (cx + 2048) * 4096 + cz + 2048, l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }
    ox = Math.min(ox, x0); oz = Math.min(oz, z0); ex = Math.max(ex, x1); ez = Math.max(ez, z1);
  }
  const w = all.length ? ex - ox + 1 : 0, h = all.length ? ez - oz + 1 : 0, i: Index = { loose: NONE, looseKey: '', away: new Map(), awayKey: '', all, lintels: map.props.map(lintelOf).filter((b): b is Body => !!b), cells: Array.from({ length: w * h }, () => NONE), ox, oz, w, h };
  for (const [k, l] of cells) i.cells[((k % 4096) - 2048 - oz) * w + Math.floor(k / 4096) - 2048 - ox] = l;
  index.set(map, i); return i;
}
/** Zuletzt gefragte Karte: spart das Nachschlagen, solange dieselbe Welt rechnet */ let recent: LevelMap | null = null, recentIndex: Index | null = null;
/** Alle Körper, die ein Akteur an dieser Stelle berühren kann */
export function bodiesNear(map: LevelMap, x: number, z: number): Body[] {
  if (map !== recent) { recentIndex = indexOf(map); recent = map; }
  const i = recentIndex!, cx = Math.floor(x / BUCKET) - i.ox, cz = Math.floor(z / BUCKET) - i.oz; return cx >= 0 && cz >= 0 && cx < i.w && cz < i.h ? i.cells[cz * i.w + cx]! : NONE;
}
/** Niedrige Bogenscheitel der Karte, gelten nur für Akteure ab `GIANT` */
export function lintelsOf(map: LevelMap): Body[] { if (map !== recent) { recentIndex = indexOf(map); recent = map; } return recentIndex!.lintels; }
/** Körper, die im Lauf vergehen und wiederkommen (Windsteine der Bossarena), derzeit stehende. Wenige, darum ohne Raster. */
export function looseOf(map: LevelMap): Body[] { if (map !== recent) { recentIndex = indexOf(map); recent = map; } return recentIndex!.loose; }
/** Ändert sich, sobald einer dazukommt oder fällt: Danach richtet sich das Wegenetz. */
export const looseKey = (map: LevelMap): string => { looseOf(map); return recentIndex!.looseKey; };
/** Gleicht sie mit den Dingen der Welt ab, einmal je Schritt; auch die Vorhersage im Browser ruft dies. Zerbrochene haben keinen Körper. */
export function syncLoose(map: LevelMap, things: readonly Interactable[]) {
  let key = '', gone = ''; for (const i of things) if (i.kind === 'wind_stone' && i.state !== 2) key += `${i.id}:${i.x}:${i.z};`; else if (i.kind === 'quest' && lifted(i)) gone += `${i.id};`; looseOf(map); const x = recentIndex!; if (x.awayKey !== gone) { x.awayKey = gone; lift(x, things); } if (x.looseKey === key) return; x.looseKey = key;
  x.loose = things.filter((i) => i.kind === 'wind_stone' && i.state !== 2).map((i) => { const r = (i.data.r as number | undefined) ?? i.radius; return { x: i.x, z: i.z, dx: 0, dz: 0, q: 0, r, cover: true, prop: { kind: 'wind_stone', x: i.x, z: i.z, rot: i.rot, scale: 1, variant: 0, collide: r } }; });
}
/** Ist dieses Auftragsziel weggenommen, gestohlen oder umgeworfen (data/quests/after)? Dann stößt dort niemand mehr an. */
const lifted = (i: Interactable): boolean => !!i.data.stolen || !!i.data.stood || (i.state === 2 && (i.data.after === 'gone' || i.data.after === 'down'));
/** Weit genug im Minus, dass kein Abstand mehr zählt. Das Wegenetz bleibt, wie es ist: Es führt nur weiter um die Stelle herum. */ const NO_BODY = -99;
function lift(x: Index, things: readonly Interactable[]) {
  for (const [b, r] of x.away) b.r = r; x.away.clear();
  for (const i of things) if (i.kind === 'quest' && lifted(i)) { const [sx, sz] = (i.data.stood as [number, number] | undefined) ?? [i.x, i.z]; for (const b of x.all) if (b.prop.hidden && b.prop.kind === i.data.look && Math.abs(b.prop.x - sx) + Math.abs(b.prop.z - sz) < 0.02 && !x.away.has(b)) { x.away.set(b, b.r); b.r = NO_BODY; } }
}
export const allBodies = (map: LevelMap): Body[] => indexOf(map).all;
